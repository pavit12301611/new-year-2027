import "./styles.css";
import { initSky } from "./sky";
import { playMorph } from "./morph";
import { $ } from "./util";

initSky();
void playMorph($("morph"), () => {});
