import React from 'react';
import { StyleSheet } from 'react-native';
import { Canvas } from '@shopify/react-native-skia';

interface GraphCanvasProps {
  width: number;
  height: number;
  children: React.ReactNode;
}

export function GraphCanvas({
  width,
  height,
  children,
}: GraphCanvasProps): React.ReactElement | null {
  // Older Skia versions request a Metal drawable even for a zero-sized view.
  if (width <= 0 || height <= 0) return null;
  return <Canvas style={styles.canvas}>{children}</Canvas>;
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
});
