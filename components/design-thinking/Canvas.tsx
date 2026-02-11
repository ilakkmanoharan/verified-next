import { useState, useRef } from "react";
import type { CanvasElement } from "@/types/design-thinking";

interface CanvasProps {
  elements: CanvasElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
}

export function Canvas({ elements, selectedElementId, onSelectElement, onUpdateElement }: CanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<{
    elementId: string;
    startX: number;
    startY: number;
    elementStartX: number;
    elementStartY: number;
  } | null>(null);

  const handleMouseDown = (e: React.MouseEvent, element: CanvasElement) => {
    e.stopPropagation();
    onSelectElement(element.id);

    // Start dragging
    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;

    setDragging({
      elementId: element.id,
      startX,
      startY,
      elementStartX: element.x,
      elementStartY: element.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;

    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const deltaX = currentX - dragging.startX;
    const deltaY = currentY - dragging.startY;

    const newX = dragging.elementStartX + deltaX;
    const newY = dragging.elementStartY + deltaY;

    onUpdateElement(dragging.elementId, { x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setDragging(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    // Deselect if clicking on empty canvas
    if (e.target === e.currentTarget || e.target === svgRef.current) {
      onSelectElement(null);
    }
  };

  return (
    <div
      className="relative h-full w-full overflow-auto bg-zinc-50"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <svg
        ref={svgRef}
        className="h-full w-full"
        style={{ minHeight: "600px", minWidth: "800px", cursor: dragging ? "grabbing" : "default" }}
        xmlns="http://www.w3.org/2000/svg"
        onClick={handleCanvasClick}
      >
        {elements.map((element) => {
          if (element.type === "shape") {
            return (
              <ShapeElement
                key={element.id}
                element={element}
                isSelected={element.id === selectedElementId}
                onMouseDown={(e) => handleMouseDown(e, element)}
              />
            );
          }
          // Text and image elements will be handled in future phases
          return null;
        })}
      </svg>
    </div>
  );
}

interface ShapeElementProps {
  element: CanvasElement & { type: "shape" };
  isSelected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
}

function ShapeElement({ element, isSelected, onMouseDown }: ShapeElementProps) {
  const { x, y, width, height, shapeKind, color } = element;
  const strokeColor = color || "#3b82f6";
  const fillColor = `${strokeColor}20`; // 20% opacity for fill
  const strokeWidth = isSelected ? 3 : 2;
  const selectedStroke = isSelected ? "#ef4444" : strokeColor; // Red when selected

  const commonProps = {
    onMouseDown,
    style: { cursor: "grab" },
    className: isSelected ? "selected-element" : "",
  };

  switch (shapeKind) {
    case "rectangle":
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            fill={fillColor}
            stroke={selectedStroke}
            strokeWidth={strokeWidth}
            rx={4}
            {...commonProps}
          />
          {isSelected && (
            <rect
              x={x - 4}
              y={y - 4}
              width={width + 8}
              height={height + 8}
              fill="none"
              stroke="#ef4444"
              strokeWidth={1}
              strokeDasharray="4 2"
              rx={6}
              pointerEvents="none"
            />
          )}
        </g>
      );

    case "square":
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            fill={fillColor}
            stroke={selectedStroke}
            strokeWidth={strokeWidth}
            rx={4}
            {...commonProps}
          />
          {isSelected && (
            <rect
              x={x - 4}
              y={y - 4}
              width={width + 8}
              height={height + 8}
              fill="none"
              stroke="#ef4444"
              strokeWidth={1}
              strokeDasharray="4 2"
              rx={6}
              pointerEvents="none"
            />
          )}
        </g>
      );

    case "circle":
      return (
        <g>
          <ellipse
            cx={x + width / 2}
            cy={y + height / 2}
            rx={width / 2}
            ry={height / 2}
            fill={fillColor}
            stroke={selectedStroke}
            strokeWidth={strokeWidth}
            {...commonProps}
          />
          {isSelected && (
            <rect
              x={x - 4}
              y={y - 4}
              width={width + 8}
              height={height + 8}
              fill="none"
              stroke="#ef4444"
              strokeWidth={1}
              strokeDasharray="4 2"
              rx={4}
              pointerEvents="none"
            />
          )}
        </g>
      );

    case "line":
      return (
        <g>
          <line
            x1={x}
            y1={y}
            x2={x + width}
            y2={y}
            stroke={selectedStroke}
            strokeWidth={Math.max(height, 2) + (isSelected ? 1 : 0)}
            strokeLinecap="round"
            {...commonProps}
          />
          {isSelected && (
            <>
              <circle cx={x} cy={y} r={6} fill="#ef4444" pointerEvents="none" />
              <circle cx={x + width} cy={y} r={6} fill="#ef4444" pointerEvents="none" />
            </>
          )}
        </g>
      );

    default:
      return null;
  }
}
