import userModel from "../models/user.model.js";
import sessionModel from "../models/session.model.js";
import config from "../config/config.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { sendEmail } from "../services/email.service.js";
import { generateOtp, getOtpHtml } from "../utils/utils.js";
import otpModel from "../models/otp.model.js";

const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const googleClient = config.GOOGLE_CLIENT_ID ? new OAuth2Client(config.GOOGLE_CLIENT_ID) : null;

async function issueSession(user, req, res, message) {
    const refreshToken = jwt.sign({
        id: user._id
    }, config.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    )

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers[ "user-agent" ]
    })

    const accessToken = jwt.sign({
        id: user._id,
        sessionId: session._id
    }, config.JWT_SECRET,
        {
            expiresIn: "15m"
        }
    )

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions())

    return res.status(200).json({
        message,
        user: {
            username: user.username,
            email: user.email,
            verified: user.verified,
            photoUrl: user.photoUrl || "",
            authProvider: user.authProvider || "local",
        },
        accessToken,
    })
}

async function generateUniqueUsername(base) {
    const cleanBase = (base || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
    let candidate = cleanBase;
    let attempt = 0;

    while (await userModel.findOne({ username: candidate })) {
        attempt += 1;
        candidate = `${cleanBase}${Math.floor(1000 + Math.random() * 9000)}`;
        if (attempt > 5) break;
    }

    return candidate;
}

export async function googleAuth(req, res) {
    try {
        if (!googleClient) {
            return res.status(503).json({
                message: "Google sign-in is not configured on the server"
            })
        }

        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Google credential is required"
            })
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: config.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();

        if (!payload?.email) {
            return res.status(401).json({
                message: "Unable to verify Google account"
            })
        }

        if (payload.email_verified === false) {
            return res.status(401).json({
                message: "Google email is not verified"
            })
        }

        let user = await userModel.findOne({
            $or: [ { googleId: payload.sub }, { email: payload.email } ]
        });

        if (user) {
            if (!user.googleId) {
                user.googleId = payload.sub;
                user.authProvider = "google";
                user.verified = true;
                if (!user.photoUrl && payload.picture) user.photoUrl = payload.picture;
                await user.save();
            }
        } else {
            const username = await generateUniqueUsername(payload.email.split("@")[ 0 ]);
            user = await userModel.create({
                username,
                email: payload.email,
                googleId: payload.sub,
                authProvider: "google",
                verified: true,
                photoUrl: payload.picture || "",
            });
        }

        return issueSession(user, req, res, "Logged in with Google successfully");
    } catch (error) {
        return res.status(401).json({
            message: "Google sign-in failed"
        })
    }
}

function getRefreshCookieOptions() {
    const isProduction = config.NODE_ENV === "production";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "strict" : "lax",
        maxAge: REFRESH_COOKIE_MAX_AGE,
    };
}

export async function register(req, res) {

    const { username, email, password } = req.body;

    const isAlreadyRegistered = await userModel.findOne({
        $or: [
            { username },
            { email }
        ]
    })

    if (isAlreadyRegistered) {
        return res.status(409).json({
            message: "Username or email already exists"
        })
    }

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    const user = await userModel.create({
        username,
        email,
        password: hashedPassword
    })

    const otp = generateOtp();
    const html = getOtpHtml(otp);

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    await otpModel.create({
        email,
        user: user._id,
        otpHash
    })

    await sendEmail(email, "OTP Verification", `Your OTP code is ${otp}`, html)

    res.status(201).json({
        message: "User registered successfully",
        user: {
            username: user.username,
            email: user.email,
            verified: user.verified
        },
    })


}

export async function login(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email })

    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password"
        })
    }

    if (!user.verified) {
        return res.status(401).json({
            message: "Email not verified"
        })
    }

    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    const isPasswordValid = hashedPassword === user.password;

    if (!isPasswordValid) {
        return res.status(401).json({
            message: "Invalid email or password"
        })
    }

    const refreshToken = jwt.sign({
        id: user._id
    }, config.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    )

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers[ "user-agent" ]
    })

    const accessToken = jwt.sign({
        id: user._id,
        sessionId: session._id
    }, config.JWT_SECRET,
        {
            expiresIn: "15m"
        }
    )

    res.cookie("refreshToken", refreshToken, getRefreshCookieOptions())

    res.status(200).json({
        message: "Logged in successfully",
        user: {
            username: user.username,
            email: user.email,
        },
        accessToken,
    })
}

export async function getMe(req, res) {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        }

        return res.status(200).json({
            message: "user fetched successfully",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified,
                photoUrl: user.photoUrl || "",
                bio: user.bio || "",
                timezone: user.timezone || "UTC",
                settings: user.settings || {},
            }
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to fetch user" });
    }
}

export async function updateProfile(req, res) {
    try {
        const { username, bio, timezone, photoUrl } = req.body;
        const updates = {};

        if (username !== undefined) updates.username = username;
        if (bio !== undefined) updates.bio = bio;
        if (timezone !== undefined) updates.timezone = timezone;
        if (photoUrl !== undefined) updates.photoUrl = photoUrl;

        if (username) {
            const usernameTaken = await userModel.findOne({ username, _id: { $ne: req.user._id } });
            if (usernameTaken) {
                return res.status(409).json({ message: "Username already taken" });
            }
        }

        const user = await userModel.findByIdAndUpdate(req.user._id, updates, { new: true }).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            message: "Profile updated successfully",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified,
                photoUrl: user.photoUrl || "",
                bio: user.bio || "",
                timezone: user.timezone || "UTC",
                settings: user.settings || {},
            },
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to update profile" });
    }
}

export async function updateSettings(req, res) {
    try {
        const { theme, notifications } = req.body;
        const update = {};

        if (theme !== undefined) update["settings.theme"] = theme;
        if (notifications?.email !== undefined) update["settings.notifications.email"] = notifications.email;
        if (notifications?.push !== undefined) update["settings.notifications.push"] = notifications.push;

        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            { $set: update },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({
            message: "Settings updated successfully",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified,
                photoUrl: user.photoUrl || "",
                bio: user.bio || "",
                timezone: user.timezone || "UTC",
                settings: user.settings || {},
            },
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to update settings" });
    }
}

export async function refreshToken(req, res) {

    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
        return res.status(401).json({
            message: "refresh token not found"
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(refreshToken, config.JWT_SECRET);
    } catch (error) {
        const message = error.name === "TokenExpiredError"
            ? "Refresh token expired"
            : "Invalid refresh token";

        return res.status(401).json({ message });
    }

    if (!decoded) {
        return res.status(401).json({
            message: "Invalid refresh token"
        });
    }

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    })

    if (!session) {
        return res.status(401).json({
            message: "invalid refresh token"
        })
    }

    const accessToken = jwt.sign({
        id: decoded.id,
        sessionId: session._id
    }, config.JWT_SECRET, { expiresIn: "15m" });

    const newRefreshToken = jwt.sign({ id: decoded.id }, config.JWT_SECRET, { expiresIn: "7d" });

    const newRefreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");

    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, getRefreshCookieOptions());

    res.status(200).json({
        message: "token refreshed successfully",
        accessToken,
        token: accessToken
    })
}

export async function logout(req, res) {

    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        return res.status(400).json({
            message: "Refresh token not found"
        })
    }

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    })

    if (!session) {
        return res.status(400).json({
            message: "Invalid refresh token"
        })
    }

    session.revoked = true;
    await session.save();

    res.clearCookie("refreshToken", getRefreshCookieOptions())

    res.status(200).json({
        message: "Logged out successfully"
    })

}

export async function logoutAll(req, res) {

    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        return res.status(400).json({
            message: "Refresh token not found"
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(refreshToken, config.JWT_SECRET);
    } catch (error) {
        const message = error.name === "TokenExpiredError"
            ? "Refresh token expired"
            : "Invalid refresh token";

        return res.status(401).json({ message });
    }

    if (!decoded) {
        return res.status(401).json({
            message: "Invalid refresh token"
        });
    }

    await sessionModel.updateMany({
        user: decoded.id,
        revoked: false
    }, {
        revoked: true
    });

    res.clearCookie("refreshToken", getRefreshCookieOptions());

    res.status(200).json({
        message: "Logged out from all devices successfully"
    });

}

export async function verifyEmail(req, res) {
    const { otp, email } = req.body

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const otpDoc = await otpModel.findOne({
        email,
        otpHash
    })

    if (!otpDoc) {
        return res.status(400).json({
            message: "Invalid OTP"
        })
    }

    const user = await userModel.findByIdAndUpdate(otpDoc.user, {
        verified: true
    }, { new: true })

    await otpModel.deleteMany({
        user: otpDoc.user
    })

    return res.status(200).json({
        message: "Email verified successfully",
        user: {
            username: user.username,
            email: user.email,
            verified: user.verified
        }
    })
}