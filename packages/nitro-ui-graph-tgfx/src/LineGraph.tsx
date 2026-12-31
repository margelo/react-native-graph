import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { View, useViewSize } from 'nitro-ui-renderer';
import {
  Blend,
  Canvas,
  Circle,
  DropShadow,
  Group,
  LinearGradient,
  Path,
  useNode,
} from 'nitro-ui-tgfx';
import type { CanvasProps, NodeHandle } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
  getXInRange,
  hasDrawableArea,
} from './core/CreateGraphPath';
import type { GraphPoint } from './core/CreateGraphPath';
import { getYForX } from './core/GetYForX';
import type { AnimatedGraphProps, GraphProps } from './core/GraphProps';
import {
  createGridLinesPath,
  DEFAULT_GRID_LINE_COLOR,
  DEFAULT_GRID_LINE_THICKNESS,
} from './core/GridLines';
import {
  INDICATOR_BORDER_MULTIPLIER,
  INDICATOR_PULSE_BLUR_RADIUS_BIG,
  INDICATOR_PULSE_BLUR_RADIUS_SMALL,
  INDICATOR_RADIUS,
} from './core/Indicator';
import { FADE_IN_LINE_MASK, LINE_MASK } from './core/LineMask';
import { createPathMorph } from './core/MorphPaths';
import type { MorphFrame, PathMorph } from './core/MorphPaths';
import type { PathCommand, Point } from './core/PathCommand';
import {
  createTickMarksPath,
  getTickMarkXs,
  TICK_MARK_OPACITY,
  TICK_MARK_THICKNESS,
} from './core/TickMarks';
import { toSvgPath } from './core/ToSvgPath';
import { getClosestPointIndex } from './core/utils/getClosestPointIndex';
import { getPersistedPointX } from './core/utils/getPersistedPointX';
import { getSelectionPosition } from './core/utils/getSelectionPosition';
import { getPulseProgress, runFrames, springRadius } from './animation';
import { getGradientFill } from './getGradientFill';
import { FILL_VIEW } from './fillView';
import { SelectionDot as DefaultSelectionDot } from './SelectionDot';
import type { SelectionDotProps } from './SelectionDot';
import { usePanGesture } from './usePanGesture';

/** Props of `LineGraph`. */
export interface LineGraphProps
  extends GraphProps,
    AnimatedGraphProps,
    Pick<CanvasProps, 'style' | 'composite'> {
  /** Layout of the graph, applied over `width` and `height`. The line follows the size it results in. */
  layout?: CanvasProps['layout'];
  /** Width of the graph in points. Without it, `layout` and the parent size the graph. */
  width?: number;
  /** Height of the graph in points. Without it, `layout` and the parent size the graph. */
  height?: number;
  /**
   * Horizontal padding applied to graph, so the pan gesture dot doesn't get cut off horizontally
   *
   * @default `lineThickness`. With `enableIndicator`, `10` or `lineThickness`, whichever is larger
   */
  horizontalPadding?: number;
  /**
   * Starts the pan gesture on a drag that is more horizontal than vertical, so a parent vertical
   * scroll view can scroll. NitroUI decides how far the finger moves before a drag starts, so any
   * number works the same. Replaces `panGestureDelay` when set.
   */
  panGestureHorizontalSlop?: number;
  /**
   * Morph the line and the gradient fill to new points with a spring. Paths that can't morph,
   * such as ones with another point count, crossfade instead.
   *
   * @default false
   */
  animated?: boolean;
  /**
   * Colors of a horizontal gradient along the line, from left to right. They override `color`
   * for the line only. One color draws a solid line, and an empty list keeps `color`.
   */
  lineColors?: string[];
  /**
   * Colors of the fill gradient below the line, from top to bottom. One color fills solid, and
   * an empty list draws no fill.
   */
  gradientFillColors?: string[];
  /** Fade the line in over its first 15%. */
  enableFadeInMask?: boolean;
  /**
   * The dot that marks the selected point while the user scrubs the graph, or `null` for none.
   */
  SelectionDot?: React.ComponentType<SelectionDotProps> | null;
}

const PAN_GESTURE_DELAY = 300;
const FADE_IN_END = 0.15;
const GRADIENT_START = { x: 0, y: 0 };

export function LineGraph({
  points,
  width,
  height,
  color,
  range,
  animated = false,
  gradientFillColors,
  lineColors,
  lineThickness = 3,
  checkExactPoints = true,
  curve = 'bezier',
  gridLines,
  tickMarks,
  tickMarkStyle,
  enableFadeInMask = false,
  enablePanGesture = false,
  panGestureDelay = PAN_GESTURE_DELAY,
  panGestureHorizontalSlop,
  persistSelectedDot = false,
  onPointSelected,
  onGestureStart,
  onGestureEnd,
  SelectionDot = DefaultSelectionDot,
  selectionDotShadowColor,
  enableIndicator = false,
  indicatorPulsating = false,
  horizontalPadding = enableIndicator
    ? Math.max(
        lineThickness,
        Math.ceil(INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER)
      )
    : lineThickness,
  verticalPadding = lineThickness,
  // The graph has a transparent background, which Android's default 'layer' composite doesn't show.
  composite = 'texture',
  layout,
  style,
}: LineGraphProps): React.ReactElement {
  // The first size arrives in the same frame as the first commit, so the empty graph never shows.
  const { ref: sizeRef, size: canvas = { width: 0, height: 0 } } =
    useViewSize();
  const pathRange = useMemo(
    () => getGraphPathRange(points, range),
    [points, range]
  );
  const pointsInRange = useMemo(
    () => getPointsInRange(points, pathRange),
    [points, pathRange]
  );
  const canDrawGraph =
    pointsInRange.length > 0 &&
    hasDrawableArea({
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding,
      verticalPadding,
    });
  const { lineCommands, fillCommands } = useMemo(() => {
    const { path, gradientPath } = createGraphPathWithGradient({
      // Padding that leaves no drawing area flips the line, so draw nothing instead.
      pointsInRange: canDrawGraph ? pointsInRange : [],
      range: pathRange,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding,
      verticalPadding,
      checkExactPoints,
      curve,
    });
    return { lineCommands: path, fillCommands: gradientPath };
  }, [
    canDrawGraph,
    pointsInRange,
    pathRange,
    canvas.width,
    canvas.height,
    horizontalPadding,
    verticalPadding,
    checkExactPoints,
    curve,
  ]);
  const linePath = useMemo(() => toSvgPath(lineCommands), [lineCommands]);
  const gridPath = useMemo(() => {
    if (gridLines == null) return undefined;
    const commands = createGridLinesPath({
      horizontalCount: gridLines.horizontal ?? 0,
      verticalCount: gridLines.vertical ?? 0,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding,
      verticalPadding,
    });
    return commands.length > 0 ? toSvgPath(commands) : undefined;
  }, [
    gridLines,
    canvas.width,
    canvas.height,
    horizontalPadding,
    verticalPadding,
  ]);
  const fillPath = useMemo(() => toSvgPath(fillCommands), [fillCommands]);
  const tickPath = useMemo(() => {
    if (tickMarks == null) return undefined;
    const xs = getTickMarkXs({
      dates: tickMarks,
      xRange: pathRange.x,
      canvasWidth: canvas.width,
      horizontalPadding,
    });
    return xs.length > 0
      ? toSvgPath(createTickMarksPath(xs, canvas.height, tickMarkStyle?.length))
      : undefined;
  }, [
    tickMarks,
    tickMarkStyle?.length,
    pathRange.x,
    canvas.width,
    canvas.height,
    horizontalPadding,
  ]);
  const fillPaint = getGradientFill(gradientFillColors);
  const linePaint = getGradientFill(lineColors);
  let strokeColors = [color, color];
  if (linePaint?.kind === 'solid')
    strokeColors = [linePaint.color, linePaint.color];
  if (linePaint?.kind === 'gradient') strokeColors = linePaint.colors;
  const shouldFillGradient = fillPaint != null;
  const drawingWidth = canvas.width - 2 * horizontalPadding;
  const lastPoint = pointsInRange[pointsInRange.length - 1];
  const indicatorX =
    lastPoint == null
      ? 0
      : Math.floor(
          Math.max(getXInRange(drawingWidth, lastPoint.date, pathRange.x), 0)
        ) + horizontalPadding;
  const indicatorY = enableIndicator
    ? getYForX(lineCommands, indicatorX) || 0
    : 0;
  const shouldPulsate = enableIndicator && indicatorPulsating && canDrawGraph;

  const lineNode = useNode();
  const fillNode = useNode();
  const fadingLineNode = useNode();
  const fadingFillNode = useNode();
  const lineMaskNode = useNode();
  const fadingLineMaskNode = useNode();
  const dotNode = useNode();
  const indicatorNode = useNode();
  const indicatorBorderNode = useNode();
  const pulseNode = useNode();

  // Values the gesture, the morph and the animations write to the nodes between renders. Each
  // render draws them too, because the next React commit overrides the nodes' written values.
  const [scrub] = useState(() => ({
    /** The line drawn now, which the dot sits on, also while it morphs. */
    shownLine: [] as PathCommand[],
    isActive: false,
    fingerX: 0,
    /** The canvas x of a dot kept after the gesture ended, or null without one. */
    persistedX: null as number | null,
    dot: { x: 0, y: 0 } as Point,
    /** Where the line dims, as a fraction of the canvas width. */
    pathEnd: 1,
    pointIndex: undefined as number | undefined,
    /** The point last reported to onPointSelected, and the one a persisted dot shows. */
    selectedPoint: undefined as GraphPoint | undefined,
    persistedPoint: undefined as GraphPoint | undefined,
    indicatorRadius: INDICATOR_RADIUS,
    pulse: 0,
  }));
  const [isDotVisible, setIsDotVisible] = useState(false);
  const morph = useRef<PathMorph | null>(null);
  const stopIndicator = useRef<(() => void) | undefined>(undefined);
  const stopPulse = useRef<(() => void) | undefined>(undefined);
  const hasDot = canDrawGraph && SelectionDot != null;
  const hasIndicator = canDrawGraph && enableIndicator;

  const drawSelection = (): void => {
    const x = scrub.isActive ? scrub.fingerX : scrub.persistedX;
    const position =
      x == null ? undefined : getSelectionPosition(scrub.shownLine, x);
    if (position != null) {
      scrub.dot = position;
      scrub.pathEnd = position.x / canvas.width;
      if (hasDot) dotNode.set({ transform: getDotTransform(position) });
    } else if (x == null) {
      scrub.pathEnd = 1;
    }
    const positions = getLinePositions(scrub.pathEnd);
    lineMaskNode.set({ positions });
    if (animated) fadingLineMaskNode.set({ positions });
  };

  const springIndicator = (target: number): void => {
    stopIndicator.current?.();
    if (!hasIndicator) {
      scrub.indicatorRadius = target;
      return;
    }
    stopIndicator.current = springRadius(
      new AnimationFrameScheduler(),
      scrub.indicatorRadius,
      target,
      (radius) => {
        scrub.indicatorRadius = radius;
        indicatorNode.set({ r: radius });
        indicatorBorderNode.set({ r: radius * INDICATOR_BORDER_MULTIPLIER });
      }
    );
  };

  const stopPulsating = (): void => {
    stopPulse.current?.();
    stopPulse.current = undefined;
    scrub.pulse = 0;
    // The selection dot replaces the indicator, so the ring hides too.
    if (shouldPulsate) pulseNode.set(getPulse(undefined));
  };

  const startPulsating = (): void => {
    if (!shouldPulsate || stopPulse.current != null) return;
    stopPulse.current = runFrames(new AnimationFrameScheduler(), (elapsed) => {
      scrub.pulse = getPulseProgress(elapsed);
      pulseNode.set(getPulse(scrub.pulse));
      return true;
    });
  };

  const selectPoint = (fingerX: number): void => {
    const index = getClosestPointIndex(
      pointsInRange,
      fingerX - horizontalPadding,
      drawingWidth,
      pathRange.x,
      checkExactPoints
    );
    if (index == null || index === scrub.pointIndex) return;
    scrub.pointIndex = index;
    const point = pointsInRange[index];
    if (point == null) return;
    scrub.selectedPoint = point;
    onPointSelected?.(point);
  };

  const resetSelection = (): void => {
    scrub.persistedPoint = undefined;
    scrub.persistedX = null;
    drawSelection();
    setIsDotVisible(false);
    springIndicator(INDICATOR_RADIUS);
    startPulsating();
  };

  const updatePersistedSelection = (): void => {
    const point = scrub.persistedPoint;
    if (point == null) return;
    const x = persistSelectedDot
      ? getPersistedPointX({
          point,
          pointsInRange,
          drawingWidth,
          horizontalPadding,
          xRange: pathRange.x,
        })
      : undefined;
    if (x == null) {
      resetSelection();
      return;
    }
    scrub.persistedX = x;
    drawSelection();
  };

  const gesture = usePanGesture(
    {
      enabled: enablePanGesture && canDrawGraph,
      holdDuration: panGestureDelay,
      horizontalSlop: panGestureHorizontalSlop,
    },
    {
      onStart: (x) => {
        scrub.isActive = true;
        scrub.fingerX = x;
        scrub.persistedPoint = undefined;
        scrub.persistedX = null;
        springIndicator(0);
        stopPulsating();
        onGestureStart?.();
        selectPoint(x);
        drawSelection();
        setIsDotVisible(true);
      },
      onMove: (x) => {
        if (!scrub.isActive) return;
        scrub.fingerX = x;
        selectPoint(x);
        drawSelection();
      },
      onEnd: () => {
        if (!scrub.isActive) return;
        scrub.isActive = false;
        onGestureEnd?.();
        scrub.pointIndex = undefined;
        // The data can shift during a pan. Keep the point reported to the caller.
        scrub.persistedPoint = persistSelectedDot
          ? scrub.selectedPoint
          : undefined;
        scrub.selectedPoint = undefined;
        if (scrub.persistedPoint == null) resetSelection();
        else updatePersistedSelection();
      },
    }
  );

  // The morph and the frame loops call the latest render's functions.
  const latest = useRef({
    drawSelection,
    updatePersistedSelection,
    onGestureEnd,
  });
  useLayoutEffect(() => {
    latest.current = { drawSelection, updatePersistedSelection, onGestureEnd };
  });

  useLayoutEffect(() => {
    if (!animated) return;
    const pathMorph = createPathMorph(
      new AnimationFrameScheduler(),
      ([line, fill]) => {
        if (line != null) {
          drawFrame(line, lineNode, fadingLineNode);
          scrub.shownLine = line.path;
          latest.current.drawSelection();
        }
        if (fill != null) drawFrame(fill, fillNode, fadingFillNode);
      }
    );
    morph.current = pathMorph;
    return () => {
      pathMorph.stop();
      morph.current = null;
    };
  }, [animated, scrub, lineNode, fillNode, fadingLineNode, fadingFillNode]);
  // A layout effect writes the morph's first frame in the same task as the commit that shows the new paths.
  useLayoutEffect(() => {
    scrub.shownLine = lineCommands;
    morph.current?.start(
      shouldFillGradient ? [lineCommands, fillCommands] : [lineCommands]
    );
    const { drawSelection: draw, updatePersistedSelection: update } =
      latest.current;
    draw();
    update();
  }, [scrub, animated, lineCommands, fillCommands, shouldFillGradient]);

  useLayoutEffect(() => {
    latest.current.updatePersistedSelection();
  }, [persistSelectedDot]);

  useLayoutEffect(() => {
    if (canDrawGraph) return;
    // Forget the selection, as the graph does when it has nothing to draw. The disabled gesture
    // may not report its end.
    if (scrub.isActive) latest.current.onGestureEnd?.();
    scrub.isActive = false;
    scrub.pointIndex = undefined;
    scrub.selectedPoint = undefined;
    scrub.persistedPoint = undefined;
    scrub.persistedX = null;
    scrub.pathEnd = 1;
    stopIndicator.current?.();
    scrub.indicatorRadius = INDICATOR_RADIUS;
    setIsDotVisible(false);
  }, [scrub, canDrawGraph]);

  useLayoutEffect(() => {
    // The gesture and a persisted dot stop the pulse, and resetSelection restarts it.
    if (!scrub.isActive && scrub.persistedPoint == null) startPulsating();
    return stopPulsating;
    // The pulse restarts only when it turns on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrub, shouldPulsate]);

  useLayoutEffect(
    () => () => {
      stopIndicator.current?.();
      stopPulse.current?.();
    },
    []
  );

  const lineGradientEnd = { x: canvas.width, y: 0 };
  const linePositions = getLinePositions(scrub.pathEnd);
  const lineMask = enableFadeInMask ? FADE_IN_LINE_MASK : LINE_MASK;
  const lineProps = {
    style: 'stroke',
    strokeWidth: lineThickness,
    strokeJoin: 'round',
    strokeCap: 'round',
  } as const;
  // dstIn keeps the line colors and takes alpha from the fade and selection mask.
  const renderLinePaint = (maskNode: NodeHandle): React.ReactElement => (
    <Blend mode="dstIn">
      <LinearGradient
        start={GRADIENT_START}
        end={lineGradientEnd}
        colors={strokeColors}
      />
      <LinearGradient
        ref={maskNode}
        start={GRADIENT_START}
        end={lineGradientEnd}
        colors={lineMask}
        positions={linePositions}
      />
    </Blend>
  );
  const fillProps = {
    color: fillPaint?.kind === 'solid' ? fillPaint.color : undefined,
    children: fillPaint?.kind === 'gradient' && (
      <LinearGradient
        start={GRADIENT_START}
        end={{ x: 0, y: canvas.height }}
        colors={fillPaint.colors}
      />
    ),
  };
  const indicatorRadius = scrub.indicatorRadius;

  return (
    <View
      ref={sizeRef}
      layout={{ width, height, ...layout }}
      gestureRecognizers={gesture == null ? undefined : [gesture]}
    >
      <Canvas layout={FILL_VIEW} style={style} composite={composite}>
        {gridPath != null && (
          <Path
            path={gridPath}
            color={gridLines?.color ?? DEFAULT_GRID_LINE_COLOR}
            style="stroke"
            strokeWidth={gridLines?.thickness ?? DEFAULT_GRID_LINE_THICKNESS}
          />
        )}
        {animated && (
          <Path ref={fadingLineNode} path="" opacity={0} {...lineProps}>
            {renderLinePaint(fadingLineMaskNode)}
          </Path>
        )}
        <Path
          ref={animated ? lineNode : undefined}
          path={linePath}
          {...lineProps}
        >
          {renderLinePaint(lineMaskNode)}
        </Path>
        {shouldFillGradient && animated && (
          <Path ref={fadingFillNode} path="" opacity={0} {...fillProps} />
        )}
        {shouldFillGradient && (
          <Path
            ref={animated ? fillNode : undefined}
            path={fillPath}
            {...fillProps}
          />
        )}
        {tickPath != null && (
          <Path
            path={tickPath}
            color={tickMarkStyle?.color ?? color}
            opacity={tickMarkStyle?.opacity ?? TICK_MARK_OPACITY}
            style="stroke"
            strokeWidth={tickMarkStyle?.thickness ?? TICK_MARK_THICKNESS}
          />
        )}
        {hasDot && (
          <Group ref={dotNode} transform={getDotTransform(scrub.dot)}>
            <SelectionDot
              isActive={isDotVisible}
              color={color}
              lineThickness={lineThickness}
              shadowColor={selectionDotShadowColor}
            />
          </Group>
        )}
        {hasIndicator && (
          <Group>
            {shouldPulsate && (
              <Circle
                ref={pulseNode}
                cx={indicatorX}
                cy={indicatorY}
                color={color}
                {...getPulse(isDotVisible ? undefined : scrub.pulse)}
              />
            )}
            <Circle
              ref={indicatorBorderNode}
              cx={indicatorX}
              cy={indicatorY}
              r={indicatorRadius * INDICATOR_BORDER_MULTIPLIER}
              color="#ffffff"
            >
              <DropShadow dx={2} dy={2} color="rgba(0,0,0,0.2)" blur={4} />
            </Circle>
            <Circle
              ref={indicatorNode}
              cx={indicatorX}
              cy={indicatorY}
              r={indicatorRadius}
              color={color}
            />
          </Group>
        )}
      </Canvas>
    </View>
  );
}

function getDotTransform({ x, y }: Point) {
  return [{ translateX: x }, { translateY: y }];
}

function getLinePositions(pathEnd: number): number[] {
  return [0, Math.min(FADE_IN_END, pathEnd), pathEnd, pathEnd, 1];
}

/** The pulse ring at `progress`, or hidden while the selection dot shows. */
function getPulse(progress: number | undefined): {
  r: number;
  opacity: number;
} {
  if (progress == null) return { r: 0, opacity: 0 };
  return {
    r:
      INDICATOR_PULSE_BLUR_RADIUS_SMALL +
      (INDICATOR_PULSE_BLUR_RADIUS_BIG - INDICATOR_PULSE_BLUR_RADIUS_SMALL) *
        progress,
    // Drawn at 40% of the line color's alpha, as the Skia graph does.
    opacity: 0.4 * (1 - progress),
  };
}

// A crossfade draws the path it replaces on a second node that fades out.
function drawFrame(
  { path, fadingPath, opacity }: MorphFrame,
  node: NodeHandle,
  fadingNode: NodeHandle
): void {
  node.set({ path: toSvgPath(path), opacity });
  fadingNode.set({
    path: fadingPath == null ? '' : toSvgPath(fadingPath),
    opacity: 1 - opacity,
  });
}
