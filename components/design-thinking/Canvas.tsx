import { useState, useRef, useEffect } from "react";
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

  const [resizing, setResizing] = useState<{
    elementId: string;
    handle: "nw" | "ne" | "sw" | "se";
    startX: number;
    startY: number;
    elementStartX: number;
    elementStartY: number;
    elementStartWidth: number;
    elementStartHeight: number;
  } | null>(null);

  const [editingTextId, setEditingTextId] = useState<string | null>(null);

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

  const handleResizeMouseDown = (
    e: React.MouseEvent,
    element: CanvasElement,
    handle: "nw" | "ne" | "sw" | "se"
  ) => {
    e.stopPropagation();
    onSelectElement(element.id);

    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;

    setResizing({
      elementId: element.id,
      handle,
      startX,
      startY,
      elementStartX: element.x,
      elementStartY: element.y,
      elementStartWidth: element.width,
      elementStartHeight: element.height,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    // Handle dragging (move)
    if (dragging) {
      const deltaX = currentX - dragging.startX;
      const deltaY = currentY - dragging.startY;

      const newX = dragging.elementStartX + deltaX;
      const newY = dragging.elementStartY + deltaY;

      onUpdateElement(dragging.elementId, { x: newX, y: newY });
    }

    // Handle resizing
    if (resizing) {
      const deltaX = currentX - resizing.startX;
      const deltaY = currentY - resizing.startY;

      let newX = resizing.elementStartX;
      let newY = resizing.elementStartY;
      let newWidth = resizing.elementStartWidth;
      let newHeight = resizing.elementStartHeight;

      switch (resizing.handle) {
        case "nw": // Top-left
          newX = resizing.elementStartX + deltaX;
          newY = resizing.elementStartY + deltaY;
          newWidth = resizing.elementStartWidth - deltaX;
          newHeight = resizing.elementStartHeight - deltaY;
          break;
        case "ne": // Top-right
          newY = resizing.elementStartY + deltaY;
          newWidth = resizing.elementStartWidth + deltaX;
          newHeight = resizing.elementStartHeight - deltaY;
          break;
        case "sw": // Bottom-left
          newX = resizing.elementStartX + deltaX;
          newWidth = resizing.elementStartWidth - deltaX;
          newHeight = resizing.elementStartHeight + deltaY;
          break;
        case "se": // Bottom-right
          newWidth = resizing.elementStartWidth + deltaX;
          newHeight = resizing.elementStartHeight + deltaY;
          break;
      }

      // Minimum size constraints
      if (newWidth < 20) newWidth = 20;
      if (newHeight < 20) newHeight = 20;

      onUpdateElement(resizing.elementId, {
        x: newX,
        y: newY,
        width: newWidth,
        height: newHeight,
      });
    }
  };

  const handleMouseUp = () => {
    setDragging(null);
    setResizing(null);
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
        style={{
          minHeight: "600px",
          minWidth: "800px",
          cursor: dragging ? "grabbing" : resizing ? "default" : "default",
        }}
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
                onResizeMouseDown={(e, handle) => handleResizeMouseDown(e, element, handle)}
              />
            );
          }
          if (element.type === "text") {
            return (
              <TextElement
                key={element.id}
                element={element}
                isSelected={element.id === selectedElementId}
                isEditing={element.id === editingTextId}
                onMouseDown={(e) => handleMouseDown(e, element)}
                onDoubleClick={() => {
                  onSelectElement(element.id);
                  setEditingTextId(element.id);
                }}
                onTextChange={(newText) => {
                  onUpdateElement(element.id, { text: newText });
                }}
                onEditEnd={() => setEditingTextId(null)}
                onResizeMouseDown={(e, handle) => handleResizeMouseDown(e, element, handle)}
              />
            );
          }
          if (element.type === "image") {
            return (
              <ImageElement
                key={element.id}
                element={element}
                isSelected={element.id === selectedElementId}
                onMouseDown={(e) => handleMouseDown(e, element)}
                onResizeMouseDown={(e, handle) => handleResizeMouseDown(e, element, handle)}
              />
            );
          }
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
  onResizeMouseDown: (e: React.MouseEvent, handle: "nw" | "ne" | "sw" | "se") => void;
}

// Resize handles component
function ResizeHandles({
  x,
  y,
  width,
  height,
  onResizeMouseDown,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  onResizeMouseDown: (e: React.MouseEvent, handle: "nw" | "ne" | "sw" | "se") => void;
}) {
  const handleSize = 8;
  const handles = [
    { handle: "nw" as const, x: x - handleSize / 2, y: y - handleSize / 2, cursor: "nw-resize" },
    { handle: "ne" as const, x: x + width - handleSize / 2, y: y - handleSize / 2, cursor: "ne-resize" },
    { handle: "sw" as const, x: x - handleSize / 2, y: y + height - handleSize / 2, cursor: "sw-resize" },
    {
      handle: "se" as const,
      x: x + width - handleSize / 2,
      y: y + height - handleSize / 2,
      cursor: "se-resize",
    },
  ];

  return (
    <>
      {handles.map(({ handle, x, y, cursor }) => (
        <rect
          key={handle}
          x={x}
          y={y}
          width={handleSize}
          height={handleSize}
          fill="white"
          stroke="#ef4444"
          strokeWidth={2}
          style={{ cursor }}
          onMouseDown={(e) => onResizeMouseDown(e, handle)}
        />
      ))}
    </>
  );
}

function ShapeElement({ element, isSelected, onMouseDown, onResizeMouseDown }: ShapeElementProps) {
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
            <>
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
              <ResizeHandles x={x} y={y} width={width} height={height} onResizeMouseDown={onResizeMouseDown} />
            </>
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
            <>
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
              <ResizeHandles x={x} y={y} width={width} height={height} onResizeMouseDown={onResizeMouseDown} />
            </>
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
            <>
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
              <ResizeHandles x={x} y={y} width={width} height={height} onResizeMouseDown={onResizeMouseDown} />
            </>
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

// Text element component
interface TextElementProps {
  element: CanvasElement & { type: "text" };
  isSelected: boolean;
  isEditing: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
  onTextChange: (newText: string) => void;
  onEditEnd: () => void;
  onResizeMouseDown: (e: React.MouseEvent, handle: "nw" | "ne" | "sw" | "se") => void;
}

function TextElement({
  element,
  isSelected,
  isEditing,
  onMouseDown,
  onDoubleClick,
  onTextChange,
  onEditEnd,
  onResizeMouseDown,
}: TextElementProps) {
  const { x, y, width, height, text, fontFamily, fontSize, color, fontWeight } = element;
  const textColor = color || "#1f2937";
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onEditEnd();
    }
  };

  return (
    <g>
      {/* Background box for text */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="white"
        stroke={isSelected ? "#ef4444" : "#d1d5db"}
        strokeWidth={isSelected ? 2 : 1}
        rx={4}
        onMouseDown={isEditing ? undefined : onMouseDown}
        onDoubleClick={onDoubleClick}
        style={{ cursor: isEditing ? "text" : "grab" }}
      />

      {/* Text content or input */}
      {isEditing ? (
        <foreignObject x={x} y={y} width={width} height={height}>
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            onBlur={onEditEnd}
            onKeyDown={handleKeyDown}
            style={{
              width: "100%",
              height: "100%",
              padding: "8px",
              border: "none",
              outline: "none",
              resize: "none",
              fontFamily: fontFamily || "Arial",
              fontSize: `${fontSize || 16}px`,
              fontWeight: fontWeight || "normal",
              color: textColor,
              backgroundColor: "transparent",
            }}
          />
        </foreignObject>
      ) : (
        <text
          x={x + 8}
          y={y + (fontSize || 16) + 8}
          fontFamily={fontFamily || "Arial"}
          fontSize={fontSize || 16}
          fontWeight={fontWeight || "normal"}
          fill={textColor}
          pointerEvents="none"
        >
          {text}
        </text>
      )}

      {/* Selection indicators */}
      {isSelected && !isEditing && (
        <>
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
          <ResizeHandles x={x} y={y} width={width} height={height} onResizeMouseDown={onResizeMouseDown} />
        </>
      )}
    </g>
  );
}

// Image element component
interface ImageElementProps {
  element: CanvasElement & { type: "image" };
  isSelected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onResizeMouseDown: (e: React.MouseEvent, handle: "nw" | "ne" | "sw" | "se") => void;
}

function ImageElement({ element, isSelected, onMouseDown, onResizeMouseDown }: ImageElementProps) {
  const { x, y, width, height, imageUrl } = element;
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Preload image to check if it loads successfully
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageLoaded(true);
      setImageError(false);
    };
    img.onerror = () => {
      setImageLoaded(false);
      setImageError(true);
    };
    img.src = imageUrl || "";
  }, [imageUrl]);

  return (
    <g>
      {/* Background for loading/error states */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="#f3f4f6"
        stroke={isSelected ? "#ef4444" : "#d1d5db"}
        strokeWidth={isSelected ? 2 : 1}
        onMouseDown={onMouseDown}
        style={{ cursor: "grab" }}
      />

      {/* Image (when loaded) */}
      {imageLoaded && !imageError && (
        <image
          href={imageUrl}
          x={x}
          y={y}
          width={width}
          height={height}
          preserveAspectRatio="none"
          style={{ cursor: "grab" }}
          onMouseDown={onMouseDown}
        />
      )}

      {/* Loading indicator */}
      {!imageLoaded && !imageError && (
        <g>
          <text
            x={x + width / 2}
            y={y + height / 2 - 10}
            textAnchor="middle"
            fontSize="14"
            fill="#6b7280"
            pointerEvents="none"
          >
            Loading...
          </text>
          <circle
            cx={x + width / 2}
            cy={y + height / 2 + 15}
            r="10"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
            strokeDasharray="15, 15"
            pointerEvents="none"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`0 ${x + width / 2} ${y + height / 2 + 15}`}
              to={`360 ${x + width / 2} ${y + height / 2 + 15}`}
              dur="1s"
              repeatCount="indefinite"
            />
          </circle>
        </g>
      )}

      {/* Error indicator */}
      {imageError && (
        <g>
          <text
            x={x + width / 2}
            y={y + height / 2 - 10}
            textAnchor="middle"
            fontSize="14"
            fill="#ef4444"
            pointerEvents="none"
          >
            Failed to load
          </text>
          <text
            x={x + width / 2}
            y={y + height / 2 + 10}
            textAnchor="middle"
            fontSize="12"
            fill="#9ca3af"
            pointerEvents="none"
          >
            Image unavailable
          </text>
        </g>
      )}

      {/* Selection indicators */}
      {isSelected && (
        <>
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
          <ResizeHandles x={x} y={y} width={width} height={height} onResizeMouseDown={onResizeMouseDown} />
        </>
      )}
    </g>
  );
}
