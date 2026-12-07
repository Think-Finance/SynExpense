import "./styles/style.css";
import { mount } from "./ui/app-shell";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("Missing #app root");
}

mount(root);
