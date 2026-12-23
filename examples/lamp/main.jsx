import React from "react";
import { createRoot } from "react-dom/client";
import "@cubee-slide/cubee-ui/styles.css";
import { Lamp } from "./device.jsx";
import { settings } from "./settings.js";

createRoot(document.getElementById("root")).render(<Lamp settings={settings}/>);
