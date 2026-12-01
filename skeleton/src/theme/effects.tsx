import "./theme.css";
import { useReducedMotion } from "./useReducedMotion";

function Effect({ name }: { name: "fog" | "flicker" | "scanlines" }) {
  const reduced = useReducedMotion();
  const mode = reduced ? "static" : "animated";
  return <div aria-hidden="true" data-effect={name} className={`hk-${name} hk-${name}--${mode}`} />;
}

export const FogEffect = () => <Effect name="fog" />;
export const FlickerEffect = () => <Effect name="flicker" />;
export const ScanlinesEffect = () => <Effect name="scanlines" />;
