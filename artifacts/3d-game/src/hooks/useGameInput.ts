import { useRef, useEffect, useCallback, useState } from "react";

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  action: boolean;
  dx: number;
  dy: number;
}

export function useGameInput() {
  const state = useRef<InputState>({
    left: false, right: false, up: false, down: false,
    action: false, dx: 0, dy: 0,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") state.current.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") state.current.right = true;
      if (e.code === "ArrowUp" || e.code === "KeyW") state.current.up = true;
      if (e.code === "ArrowDown" || e.code === "KeyS") state.current.down = true;
      if (e.code === "Space") state.current.action = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") state.current.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") state.current.right = false;
      if (e.code === "ArrowUp" || e.code === "KeyW") state.current.up = false;
      if (e.code === "ArrowDown" || e.code === "KeyS") state.current.down = false;
      if (e.code === "Space") state.current.action = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const setJoystick = useCallback((x: number, y: number) => {
    state.current.dx = x;
    state.current.dy = y;
    const threshold = 0.3;
    state.current.left = x < -threshold;
    state.current.right = x > threshold;
    state.current.up = y > threshold;
    state.current.down = y < -threshold;
  }, []);

  const setAction = useCallback((pressed: boolean) => {
    state.current.action = pressed;
  }, []);

  return { inputRef: state, setJoystick, setAction };
}

export function useIsTouchDevice() {
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    setIsTouch("ontouchstart" in window || navigator.maxTouchPoints > 0);
  }, []);
  return isTouch;
}
