import { createContext, useContext } from "react";

export const FocusContext = createContext(null);
export const useFocusTimer = () => useContext(FocusContext);
export const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
