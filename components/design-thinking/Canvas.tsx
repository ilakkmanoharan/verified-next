import type { CanvasElement } from "@/types/design-thinking";

interface CanvasProps {
  elements: CanvasElement[];
}

export function Canvas({ elements }: CanvasProps) {
  return (
    <div className="relative h-full w-full overflow-auto bg-zinc-50">
      <svg
        className="h-full w-full"
        style={{ minHeight: "600px", minWidth: "800px" }}
        xmlns="http://www.w3.org/2000/svg"
      >
        {elements.map((element) => {
          if (element.type === "shape") {
            return <ShapeElement key={element.id} element={element} />;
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
}

function ShapeElement({ element }: ShapeElementProps) {
  const { x, y, width, height, shapeKind, color } = element;
  const strokeColor = color || "#3b82f6";
  const fillColor = `${strokeColor}20`; // 20% opacity for fill

  switch (shapeKind) {
    case "rectangle":
      return (
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={2}
          rx={4}
        />
      );

    case "square":
      return (
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={2}
          rx={4}
        />
      );

    case "circle":
      return (
        <ellipse
          cx={x + width / 2}
          cy={y + height / 2}
          rx={width / 2}
          ry={height / 2}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={2}
        />
      );

    case "line":
      return (
        <line
          x1={x}
          y1={y}
          x2={x + width}
          y2={y}
          stroke={strokeColor}
          strokeWidth={Math.max(height, 2)}
          strokeLinecap="round"
        />
      );

    default:
      return null;
  }
}
