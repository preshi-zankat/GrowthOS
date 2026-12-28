import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { updateProfile } from "../services/Userservice.js";
import { ErrorNote, Panel } from "./ui.jsx";

// Crops to a square and shrinks, so the photo stays small enough to save.
function toAvatar(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 256, 256);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

export default function ProfilePhoto() {
  const { user, refreshSession } = useAuth();
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  async function savePhoto(photoUrl) {
    await updateProfile({ photoUrl });
    await refreshSession();
  }

  async function run(name, task, fallback) {
    setBusy(name);
    setProblem("");
    try {
      await task();
    } catch (err) {
      setProblem(err?.response?.data?.message || fallback);
    } finally {
      setBusy("");
    }
  }

  function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) run("photo", async () => savePhoto(await toAvatar(file)), "Couldn't upload that image. Try a JPG or PNG.");
  }

  return (
    <div className="space-y-3">
      <ErrorNote message={problem} />
      <Panel title="Profile photo">
        <div className="flex flex-wrap items-center gap-4">
          {user?.photoUrl ? (
            <img src={user.photoUrl} alt="Your profile" referrerPolicy="no-referrer" className="h-24 w-24 rounded-full border border-line object-cover" />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-soft text-2xl font-bold uppercase">
              {(user?.username || "U").trim().slice(0, 2)}
            </span>
          )}
          <div className="min-w-0 space-y-2">
            <p className="break-words font-semibold">{user?.username}</p>
            <div className="flex flex-wrap gap-2">
              <label className="btn-primary cursor-pointer">
                <ImagePlus size={16} /> {busy === "photo" ? "Saving..." : "Upload photo"}
                <input type="file" accept="image/*" onChange={upload} disabled={Boolean(busy)} className="sr-only" />
              </label>
              {user?.photoUrl && (
                <button type="button" disabled={Boolean(busy)} onClick={() => run("photo", () => savePhoto(""), "Couldn't remove the photo")} className="btn-outline">
                  <Trash2 size={15} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}