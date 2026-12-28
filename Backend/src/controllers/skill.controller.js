import Skill from "../models/skill.model.js";

export async function getSkills(req, res) {
  try {
    const skills = await Skill.find({ user: req.user._id }).sort({ updatedAt: -1 });
    return res.json({ skills });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch skills" });
  }
}

export async function getSkill(req, res) {
  try {
    const skill = await Skill.findOne({ _id: req.params.id, user: req.user._id });
    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }
    return res.json({ skill });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch skill" });
  }
}

export async function createSkill(req, res) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
    };
    const skill = await Skill.create(payload);
    return res.status(201).json({ skill });
  } catch (error) {
    return res.status(500).json({ message: "Unable to create skill" });
  }
}

export async function updateSkill(req, res) {
  try {
    const skill = await Skill.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }
    return res.json({ skill });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update skill" });
  }
}

export async function deleteSkill(req, res) {
  try {
    const skill = await Skill.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!skill) {
      return res.status(404).json({ message: "Skill not found" });
    }
    return res.json({ message: "Skill removed" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete skill" });
  }
}
