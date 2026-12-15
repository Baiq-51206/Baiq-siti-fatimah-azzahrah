import { useEffect, useRef } from 'react';
import { PabxSceneController } from '../scene/PabxSceneController';
import { ActiveCallState, EndpointId, ZoneId } from '../types/pabx';

interface PabxViewportProps {
  callState: ActiveCallState;
  cameraPreset: ZoneId;
  cameraTrigger: number;
  focusedEndpoint: EndpointId | null;
  endpointFocusTrigger: number;
  onSelectEndpoint3D: (id: EndpointId) => void;
}

export function PabxViewport({
  callState,
  cameraPreset,
  cameraTrigger,
  focusedEndpoint,
  endpointFocusTrigger,
  onSelectEndpoint3D,
}: PabxViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PabxSceneController | null>(null);
  const onSelectRef = useRef(onSelectEndpoint3D);
  onSelectRef.current = onSelectEndpoint3D;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new PabxSceneController(container, (id) => {
      onSelectRef.current(id);
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.updateCallState(callState);
  }, [callState]);

  useEffect(() => {
    if (cameraTrigger > 0) {
      controllerRef.current?.focusCameraPreset(cameraPreset);
    }
  }, [cameraPreset, cameraTrigger]);

  useEffect(() => {
    if (endpointFocusTrigger > 0 && focusedEndpoint) {
      controllerRef.current?.focusEndpoint(focusedEndpoint);
    }
  }, [focusedEndpoint, endpointFocusTrigger]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full"
      aria-label="Viewport Simulasi 3D Sistem PABX Hibrida Bandara Sultan Hasanuddin"
    />
  );
}
