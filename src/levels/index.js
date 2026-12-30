import { settings } from "../core/settings.js";
import lateShift from "./late-shift.js";
import theLab from "./the-lab.js";
import theWorkbench from "./the-workbench.js";

// Every level. ready: true = players can pick it. The others only show up while you are building the game.
export const levels = [lateShift, theLab, theWorkbench];
export const current = () => levels.find((l) => l.number === +settings.level && (l.ready || import.meta.env.DEV)) ?? lateShift;
