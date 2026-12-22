import React from 'react';
import { AnimatedLineGraph } from './AnimatedLineGraph';
import type { LineGraphProps } from './LineGraphProps';
import { StaticLineGraph } from './StaticLineGraph';

function LineGraphImpl({
  animated,
  ...props
}: LineGraphProps): React.ReactElement {
  if (animated) return <AnimatedLineGraph {...props} />;
  return <StaticLineGraph {...props} />;
}

export const LineGraph = React.memo(LineGraphImpl);
