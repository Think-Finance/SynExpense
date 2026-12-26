// Application entry point: loads global styles and mounts the app shell.

import { mount } from "./ui/app-shell";
import "./styles/index.css";

document.title = "SynExpense";
document.documentElement.lang = "en";

let root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  root = document.createElement("div");
  root.id = "app";
  document.body.append(root);
}

mount(root);
