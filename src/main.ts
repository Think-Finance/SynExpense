// Application entry point: loads global styles and mounts the app shell.

import "./styles/style.css";
import "./styles/auth.css";
import "./styles/dashboard.css";
import { mount } from "./ui/app-shell";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("Missing #app root");
}

mount(root);
