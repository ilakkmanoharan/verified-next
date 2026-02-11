"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import type { DesignThinkingTask, PhaseId, PhaseState, ShapeKind, CanvasElement } from "@/types/design-thinking";
import { PhaseContent } from "./PhaseContent";
import { Canvas } from "./Canvas";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase/app";
import { useAuth } from "@/lib/firebase/auth";
import { createDesignThinkingTask } from "@/lib/firebase/firestore";

// Generate unique ID for canvas elements
function generateId(): string {
  return `el_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

interface DesignThinkingWorkspaceProps {
  task: DesignThinkingTask & { id: string };
  onTaskUpdate: (updates: Partial<DesignThinkingTask>) => Promise<void>;
}

type SidebarTab = "elements" | "text" | "uploads" | "tools";
type SaveStatus = "idle" | "saving" | "saved" | "error";

export function DesignThinkingWorkspace({ task, onTaskUpdate }: DesignThinkingWorkspaceProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [currentPhase, setCurrentPhase] = useState<PhaseId>("empathize");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("elements");

  // Task title in local state
  const [title, setTitle] = useState(task.title || "Untitled design");

  // Per-phase canvas state (loaded from task.phases)
  const [phaseStates, setPhaseStates] = useState<Record<PhaseId, PhaseState>>({
    empathize: { elements: [] },
    define: { elements: [] },
    ideate: { elements: [] },
    prototype: { elements: [] },
    test: { elements: [] },
  });

  // Save status
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Selected element for editing/moving
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  // Uploaded images
  const [uploadedImages, setUploadedImages] = useState<{ name: string; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Clipboard for cut/copy/paste
  const [clipboard, setClipboard] = useState<CanvasElement[]>([]);

  // Undo/Redo history per phase
  const [history, setHistory] = useState<Record<PhaseId, { past: PhaseState[]; future: PhaseState[] }>>({
    empathize: { past: [], future: [] },
    define: { past: [], future: [] },
    ideate: { past: [], future: [] },
    prototype: { past: [], future: [] },
    test: { past: [], future: [] },
  });

  // Load phase states from task when component mounts or task changes
  // This populates all five phase canvases with their saved elements
  useEffect(() => {
    if (task.phases) {
      const loadedPhases = {
        empathize: task.phases.empathize || { elements: [] },
        define: task.phases.define || { elements: [] },
        ideate: task.phases.ideate || { elements: [] },
        prototype: task.phases.prototype || { elements: [] },
        test: task.phases.test || { elements: [] },
      };
      setPhaseStates(loadedPhases);
      console.log("Loaded phase states from Firestore:", {
        empathize: loadedPhases.empathize.elements.length,
        define: loadedPhases.define.elements.length,
        ideate: loadedPhases.ideate.elements.length,
        prototype: loadedPhases.prototype.elements.length,
        test: loadedPhases.test.elements.length,
      });
    }
  }, [task]);

  // Sync title from task prop
  // This ensures the title input shows the loaded task title
  useEffect(() => {
    if (task.title) {
      setTitle(task.title);
      console.log("Loaded task title:", task.title);
    }
  }, [task.title]);

  // Get current phase state
  const currentPhaseState = phaseStates[currentPhase];

  // Get current phase history
  const currentHistory = history[currentPhase];
  const canUndo = currentHistory.past.length > 0;
  const canRedo = currentHistory.future.length > 0;

  // Get selected element
  const selectedElement = selectedElementId
    ? currentPhaseState.elements.find((el) => el.id === selectedElementId)
    : null;

  // Check if selected element is text
  const selectedTextElement = selectedElement?.type === "text" ? selectedElement : null;

  // Debounced save function
  const debouncedSave = useCallback(
    async (updates: Partial<DesignThinkingTask>) => {
      // Clear existing timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      setSaveStatus("saving");

      // Debounce for 1 second
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await onTaskUpdate(updates);
          setSaveStatus("saved");
          // Reset to idle after 2 seconds
          setTimeout(() => setSaveStatus("idle"), 2000);
        } catch (error) {
          console.error("Save failed:", error);
          setSaveStatus("error");
          // Reset to idle after 3 seconds
          setTimeout(() => setSaveStatus("idle"), 3000);
        }
      }, 1000);
    },
    [onTaskUpdate]
  );

  // Manual save function (no debounce)
  const saveNow = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    setSaveStatus("saving");
    try {
      await onTaskUpdate({ title, phases: phaseStates });
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch (error) {
      console.error("Save failed:", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  };

  // Push current state to history before making a change
  const pushToHistory = (phaseId: PhaseId) => {
    setHistory((prev) => ({
      ...prev,
      [phaseId]: {
        past: [...prev[phaseId].past, phaseStates[phaseId]],
        future: [], // Clear future (redo stack) when new action is performed
      },
    }));
  };

  // Update phase state and persist to Firestore
  const updatePhaseState = (phaseId: PhaseId, newState: PhaseState, skipHistory = false) => {
    // Push to history before updating (unless explicitly skipped for undo/redo)
    if (!skipHistory) {
      pushToHistory(phaseId);
    }

    const updatedPhases = {
      ...phaseStates,
      [phaseId]: newState,
    };
    setPhaseStates(updatedPhases);
    debouncedSave({ phases: updatedPhases });
  };

  // Undo action
  const handleUndo = () => {
    if (!canUndo) return;

    const currentState = phaseStates[currentPhase];
    const pastStates = currentHistory.past;
    const previousState = pastStates[pastStates.length - 1];

    // Update history
    setHistory((prev) => ({
      ...prev,
      [currentPhase]: {
        past: pastStates.slice(0, -1),
        future: [currentState, ...prev[currentPhase].future],
      },
    }));

    // Update phase state (skip history to avoid pushing again)
    updatePhaseState(currentPhase, previousState, true);
    console.log(`Undo: Restored previous state for ${currentPhase} phase`);
  };

  // Redo action
  const handleRedo = () => {
    if (!canRedo) return;

    const currentState = phaseStates[currentPhase];
    const futureStates = currentHistory.future;
    const nextState = futureStates[0];

    // Update history
    setHistory((prev) => ({
      ...prev,
      [currentPhase]: {
        past: [...prev[currentPhase].past, currentState],
        future: futureStates.slice(1),
      },
    }));

    // Update phase state (skip history to avoid pushing again)
    updatePhaseState(currentPhase, nextState, true);
    console.log(`Redo: Restored next state for ${currentPhase} phase`);
  };

  // Handle title update with auto-save
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    debouncedSave({ title: newTitle.trim() || "Untitled design" });
  };

  // Handle title blur or Enter key (immediate save)
  const handleTitleSave = async () => {
    if (title.trim() !== task.title) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      setSaveStatus("saving");
      try {
        await onTaskUpdate({ title: title.trim() || "Untitled design" });
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } catch (error) {
        console.error("Save failed:", error);
        setSaveStatus("error");
        setTimeout(() => setSaveStatus("idle"), 3000);
      }
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Add shape element to current phase canvas
  const addShapeElement = (shapeKind: ShapeKind) => {
    // Default positions and sizes for different shapes
    const shapeDefaults: Record<ShapeKind, { width: number; height: number }> = {
      rectangle: { width: 200, height: 100 },
      square: { width: 100, height: 100 },
      circle: { width: 100, height: 100 },
      line: { width: 150, height: 2 },
    };

    const defaults = shapeDefaults[shapeKind];

    const newElement: CanvasElement = {
      id: generateId(),
      type: "shape",
      shapeKind,
      x: 100, // Default x position
      y: 100, // Default y position
      width: defaults.width,
      height: defaults.height,
      color: "#3b82f6", // Default blue color
    };

    // Add to current phase state
    const updatedElements = [...currentPhaseState.elements, newElement];
    updatePhaseState(currentPhase, { elements: updatedElements });

    console.log(`Added ${shapeKind} to ${currentPhase} phase:`, newElement);
  };

  // Add text element to current phase canvas
  const addTextElement = () => {
    const newElement: CanvasElement = {
      id: generateId(),
      type: "text",
      text: "Double-click to edit",
      x: 150, // Default x position
      y: 150, // Default y position
      width: 200, // Default width for text box
      height: 50, // Default height for text box
      fontFamily: "Arial",
      fontSize: 16,
      color: "#1f2937", // Dark gray text
      fontWeight: "normal",
    };

    // Add to current phase state
    const updatedElements = [...currentPhaseState.elements, newElement];
    updatePhaseState(currentPhase, { elements: updatedElements });

    console.log(`Added text box to ${currentPhase} phase:`, newElement);
  };

  // Add image element to current phase canvas
  const addImageElement = (imageUrl: string, imageName: string) => {
    const newElement: CanvasElement = {
      id: generateId(),
      type: "image",
      imageUrl,
      x: 120, // Default x position
      y: 120, // Default y position
      width: 200, // Default width
      height: 200, // Default height
    };

    // Add to current phase state
    const updatedElements = [...currentPhaseState.elements, newElement];
    updatePhaseState(currentPhase, { elements: updatedElements });

    console.log(`Added image "${imageName}" to ${currentPhase} phase:`, newElement);
  };

  // Update a specific element's properties
  const handleUpdateElement = (elementId: string, updates: Partial<CanvasElement>) => {
    const updatedElements = currentPhaseState.elements.map((el) =>
      el.id === elementId ? { ...el, ...updates } : el
    );
    updatePhaseState(currentPhase, { elements: updatedElements });
  };

  // Handle element selection
  const handleSelectElement = (elementId: string | null) => {
    setSelectedElementId(elementId);
  };

  // Update text element properties
  const handleUpdateTextProperty = (property: string, value: string | number) => {
    if (!selectedTextElement) return;

    handleUpdateElement(selectedTextElement.id, { [property]: value });
    console.log(`Updated text ${property}:`, value);
  };

  // Handle image upload to Cloud Storage
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be less than 5MB");
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      // Create storage path: users/{userId}/design-thinking/{taskId}/{filename}
      const timestamp = Date.now();
      const filename = `${timestamp}_${file.name}`;
      const storagePath = `users/${user.uid}/design-thinking/${task.id}/${filename}`;
      const storageRef = ref(storage, storagePath);

      // Upload file
      await uploadBytes(storageRef, file);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);

      // Add to uploaded images list
      setUploadedImages((prev) => [...prev, { name: file.name, url: downloadURL }]);

      console.log(`Uploaded image: ${file.name} to ${storagePath}`);
      console.log(`Download URL: ${downloadURL}`);

      // Reset file input
      e.target.value = "";
    } catch (error) {
      console.error("Upload failed:", error);
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // Clear selection when changing phases
  useEffect(() => {
    setSelectedElementId(null);
  }, [currentPhase]);

  // Delete selected element
  const handleDeleteElement = () => {
    if (!selectedElementId) return;

    const updatedElements = currentPhaseState.elements.filter((el) => el.id !== selectedElementId);
    updatePhaseState(currentPhase, { elements: updatedElements });
    setSelectedElementId(null);
    console.log(`Deleted element ${selectedElementId} from ${currentPhase} phase`);
  };

  // Copy selected element to clipboard
  const handleCopy = () => {
    if (!selectedElementId) return;

    const elementToCopy = currentPhaseState.elements.find((el) => el.id === selectedElementId);
    if (!elementToCopy) return;

    setClipboard([elementToCopy]);
    console.log(`Copied element ${selectedElementId} to clipboard`);
  };

  // Cut selected element (copy then delete)
  const handleCut = () => {
    if (!selectedElementId) return;

    const elementToCut = currentPhaseState.elements.find((el) => el.id === selectedElementId);
    if (!elementToCut) return;

    setClipboard([elementToCut]);
    handleDeleteElement();
    console.log(`Cut element ${selectedElementId} to clipboard`);
  };

  // Paste clipboard elements to canvas
  const handlePaste = () => {
    if (clipboard.length === 0) return;

    const newElements = clipboard.map((el) => ({
      ...el,
      id: generateId(), // New ID
      x: el.x + 20, // Offset position
      y: el.y + 20, // Offset position
    }));

    const updatedElements = [...currentPhaseState.elements, ...newElements];
    updatePhaseState(currentPhase, { elements: updatedElements });

    // Select the first pasted element
    if (newElements.length > 0) {
      setSelectedElementId(newElements[0].id);
    }

    console.log(`Pasted ${newElements.length} element(s) to ${currentPhase} phase`);
  };

  // Create new task and navigate to it
  const handleNewTask = async () => {
    if (!user) return;

    // Check for unsaved changes
    if (saveStatus === "saving" || saveStatus === "error") {
      const confirmed = window.confirm(
        "You have unsaved changes. Are you sure you want to create a new task? Any unsaved work will be lost."
      );
      if (!confirmed) return;
    }

    try {
      // Create new task with default title and empty phases
      const newTaskId = await createDesignThinkingTask({
        userId: user.uid,
        title: "Untitled Design Thinking Task",
      });

      console.log(`Created new task: ${newTaskId}`);

      // Navigate to new task
      router.push(`/design-thinking/${newTaskId}`);
    } catch (error) {
      console.error("Failed to create new task:", error);
      alert("Failed to create new task. Please try again.");
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo: Ctrl+Z (or Cmd+Z on Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Redo: Ctrl+Shift+Z or Ctrl+Y (or Cmd+Shift+Z or Cmd+Y on Mac)
      if ((e.ctrlKey || e.metaKey) && (e.shiftKey && e.key === "z" || e.key === "y")) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Copy: Ctrl+C (or Cmd+C on Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === "c" && selectedElementId) {
        e.preventDefault();
        handleCopy();
        return;
      }

      // Cut: Ctrl+X (or Cmd+X on Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === "x" && selectedElementId) {
        e.preventDefault();
        handleCut();
        return;
      }

      // Paste: Ctrl+V (or Cmd+V on Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === "v" && clipboard.length > 0) {
        e.preventDefault();
        handlePaste();
        return;
      }

      // Toggle sidebar: Ctrl+B (or Cmd+B on Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
        return;
      }

      // Delete or Backspace key
      if ((e.key === "Delete" || e.key === "Backspace") && selectedElementId) {
        // Prevent default browser behavior (e.g., navigate back)
        e.preventDefault();
        handleDeleteElement();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedElementId, currentPhase, currentPhaseState, canUndo, canRedo, clipboard]);

  return (
    <div className="flex h-screen flex-col bg-zinc-950">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-4">
          {/* Task Title */}
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            onBlur={handleTitleSave}
            onKeyDown={handleTitleKeyDown}
            className="min-w-[300px] border-none bg-transparent text-lg font-semibold text-white outline-none focus:ring-0"
            placeholder="Untitled design"
          />

          {/* Save Status */}
          <div className="flex items-center gap-2">
            {saveStatus === "saving" && (
              <>
                <svg className="h-4 w-4 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span className="text-sm text-blue-400">Saving...</span>
              </>
            )}
            {saveStatus === "saved" && (
              <>
                <svg className="h-4 w-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm text-green-400">Saved</span>
              </>
            )}
            {saveStatus === "error" && (
              <>
                <svg className="h-4 w-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="text-sm text-red-400">Save failed</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* New Task Button */}
          <button
            onClick={handleNewTask}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white"
            title="Create new design thinking task"
          >
            New
          </button>

          {/* Save Button */}
          <button
            onClick={saveNow}
            disabled={saveStatus === "saving"}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Save
          </button>

          {/* Undo/Redo */}
          <div className="flex gap-2">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
              title={`Undo (${navigator.platform.includes("Mac") ? "⌘Z" : "Ctrl+Z"})`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                />
              </svg>
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
              title={`Redo (${navigator.platform.includes("Mac") ? "⌘⇧Z" : "Ctrl+Shift+Z"})`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6"
                />
              </svg>
            </button>
          </div>

          {/* Cut/Copy/Paste */}
          <div className="flex gap-2 border-l border-zinc-700 pl-4">
            <button
              onClick={handleCut}
              disabled={!selectedElementId}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
              title={`Cut (${navigator.platform.includes("Mac") ? "⌘X" : "Ctrl+X"})`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"
                />
              </svg>
            </button>
            <button
              onClick={handleCopy}
              disabled={!selectedElementId}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
              title={`Copy (${navigator.platform.includes("Mac") ? "⌘C" : "Ctrl+C"})`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </button>
            <button
              onClick={handlePaste}
              disabled={clipboard.length === 0}
              className="rounded p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-zinc-400"
              title={`Paste (${navigator.platform.includes("Mac") ? "⌘V" : "Ctrl+V"})`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        {sidebarOpen && (
          <div className="flex w-64 flex-col border-r border-zinc-800 bg-zinc-900">
            {/* Sidebar Header with Collapse Button */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
              <span className="text-xs font-semibold uppercase text-zinc-500">Sidebar</span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                title={`Collapse sidebar (${navigator.platform.includes("Mac") ? "⌘B" : "Ctrl+B"})`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                  />
                </svg>
              </button>
            </div>

            {/* Sidebar Tabs */}
            <div className="flex border-b border-zinc-800">
              {(["elements", "text", "uploads", "tools"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSidebarTab(tab)}
                  className={`flex-1 border-b-2 px-4 py-3 text-sm font-medium capitalize transition-colors ${
                    sidebarTab === tab
                      ? "border-blue-500 text-white"
                      : "border-transparent text-zinc-400 hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {sidebarTab === "elements" && (
                <div className="space-y-2">
                  <h3 className="mb-3 text-sm font-semibold text-white">Basic Shapes</h3>
                  <button
                    onClick={() => addShapeElement("rectangle")}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700 hover:border-blue-500"
                  >
                    <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <rect x="4" y="6" width="16" height="12" strokeWidth={2} rx="2" />
                    </svg>
                    <span>Rectangle</span>
                  </button>
                  <button
                    onClick={() => addShapeElement("line")}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700 hover:border-blue-500"
                  >
                    <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <line x1="4" y1="12" x2="20" y2="12" strokeWidth={2} strokeLinecap="round" />
                    </svg>
                    <span>Line</span>
                  </button>
                  <button
                    onClick={() => addShapeElement("square")}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700 hover:border-blue-500"
                  >
                    <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <rect x="6" y="6" width="12" height="12" strokeWidth={2} rx="2" />
                    </svg>
                    <span>Square</span>
                  </button>
                  <button
                    onClick={() => addShapeElement("circle")}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700 hover:border-blue-500"
                  >
                    <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <circle cx="12" cy="12" r="6" strokeWidth={2} />
                    </svg>
                    <span>Circle</span>
                  </button>
                </div>
              )}

              {sidebarTab === "text" && (
                <div className="space-y-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">Text</h3>
                  <button
                    onClick={addTextElement}
                    className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 transition-colors hover:bg-zinc-700 hover:border-blue-500"
                  >
                    <svg className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span>Add Text Box</span>
                  </button>

                  {selectedTextElement ? (
                    <div className="space-y-3 border-t border-zinc-800 pt-4">
                      <h4 className="flex items-center gap-2 text-xs font-medium text-blue-400">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                        Editing Selected Text
                      </h4>

                      <div className="space-y-2">
                        <label className="block text-xs text-zinc-400">Font Family</label>
                        <select
                          value={selectedTextElement.fontFamily || "Arial"}
                          onChange={(e) => handleUpdateTextProperty("fontFamily", e.target.value)}
                          className="w-full rounded border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="Arial">Arial</option>
                          <option value="Times New Roman">Times New Roman</option>
                          <option value="Courier New">Courier New</option>
                          <option value="Georgia">Georgia</option>
                          <option value="Verdana">Verdana</option>
                          <option value="Helvetica">Helvetica</option>
                          <option value="Comic Sans MS">Comic Sans MS</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs text-zinc-400">Font Size</label>
                        <select
                          value={selectedTextElement.fontSize || 16}
                          onChange={(e) => handleUpdateTextProperty("fontSize", parseInt(e.target.value))}
                          className="w-full rounded border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300 focus:border-blue-500 focus:outline-none"
                        >
                          <option value={10}>10px</option>
                          <option value={12}>12px</option>
                          <option value={14}>14px</option>
                          <option value={16}>16px</option>
                          <option value={18}>18px</option>
                          <option value={20}>20px</option>
                          <option value={24}>24px</option>
                          <option value={28}>28px</option>
                          <option value={32}>32px</option>
                          <option value={36}>36px</option>
                          <option value={48}>48px</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs text-zinc-400">Font Weight</label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateTextProperty("fontWeight", "normal")}
                            className={`flex-1 rounded border px-3 py-2 text-sm transition-colors ${
                              selectedTextElement.fontWeight === "normal"
                                ? "border-blue-500 bg-blue-500/20 text-blue-300"
                                : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                            }`}
                          >
                            Normal
                          </button>
                          <button
                            onClick={() => handleUpdateTextProperty("fontWeight", "bold")}
                            className={`flex-1 rounded border px-3 py-2 text-sm font-bold transition-colors ${
                              selectedTextElement.fontWeight === "bold"
                                ? "border-blue-500 bg-blue-500/20 text-blue-300"
                                : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                            }`}
                          >
                            Bold
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs text-zinc-400">Text Color</label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={selectedTextElement.color || "#1f2937"}
                            onChange={(e) => handleUpdateTextProperty("color", e.target.value)}
                            className="h-10 w-full rounded border border-zinc-700 bg-zinc-800 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={selectedTextElement.color || "#1f2937"}
                            onChange={(e) => handleUpdateTextProperty("color", e.target.value)}
                            className="flex-1 rounded border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300 focus:border-blue-500 focus:outline-none font-mono"
                            placeholder="#000000"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-zinc-800 pt-4">
                      <p className="text-xs text-zinc-500">
                        Select a text box to edit its font, size, and color
                      </p>
                    </div>
                  )}
                </div>
              )}

              {sidebarTab === "uploads" && (
                <div className="space-y-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">Uploads</h3>

                  {/* Upload Button */}
                  <label className="block">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                    <div className="flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-700 bg-zinc-800 p-6 text-center text-sm transition-colors hover:border-blue-500 hover:bg-zinc-700">
                      {uploading ? (
                        <>
                          <svg
                            className="h-8 w-8 animate-spin text-blue-400"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          <span className="text-zinc-400">Uploading...</span>
                        </>
                      ) : (
                        <>
                          <svg
                            className="h-8 w-8 text-zinc-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                            />
                          </svg>
                          <span className="text-zinc-400">Click to upload image</span>
                          <span className="text-xs text-zinc-600">PNG, JPG, GIF up to 5MB</span>
                        </>
                      )}
                    </div>
                  </label>

                  {/* Upload Error */}
                  {uploadError && (
                    <div className="rounded border border-red-800 bg-red-900/20 p-3 text-xs text-red-400">
                      {uploadError}
                    </div>
                  )}

                  {/* Uploaded Images List */}
                  {uploadedImages.length > 0 && (
                    <div className="space-y-2 border-t border-zinc-800 pt-4">
                      <h4 className="text-xs font-medium text-zinc-400">
                        Uploaded Images ({uploadedImages.length})
                      </h4>
                      <div className="space-y-2">
                        {uploadedImages.map((img, index) => (
                          <button
                            key={index}
                            onClick={() => addImageElement(img.url, img.name)}
                            className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 bg-zinc-800 p-2 text-left text-sm transition-colors hover:border-blue-500 hover:bg-zinc-700"
                          >
                            <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded border border-zinc-600">
                              <img
                                src={img.url}
                                alt={img.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <p className="truncate text-xs text-zinc-300">{img.name}</p>
                              <p className="text-xs text-blue-400">Click to place on canvas</p>
                            </div>
                            <svg
                              className="h-4 w-4 flex-shrink-0 text-zinc-500"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 4v16m8-8H4"
                              />
                            </svg>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-zinc-500">
                        Click an image above to place it on the canvas
                      </p>
                    </div>
                  )}
                </div>
              )}

              {sidebarTab === "tools" && (
                <div className="space-y-2">
                  <h3 className="mb-3 text-sm font-semibold text-white">Tools</h3>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Select
                  </button>
                  <button className="w-full rounded-lg border border-zinc-700 bg-zinc-800 p-3 text-left text-sm text-zinc-300 hover:bg-zinc-700">
                    Pan / Zoom
                  </button>
                </div>
              )}
            </div>

            {/* Collapse Button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="border-t border-zinc-800 p-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              ← Collapse
            </button>
          </div>
        )}

        {/* Sidebar Toggle (when collapsed) */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex w-12 items-center justify-center border-r border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            title={`Expand sidebar (${navigator.platform.includes("Mac") ? "⌘B" : "Ctrl+B"})`}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 5l7 7-7 7M5 5l7 7-7 7"
              />
            </svg>
          </button>
        )}

        {/* Main Area */}
        <div className="flex flex-1 flex-col">
          {/* Phase Tabs */}
          <div className="flex border-b border-zinc-800 bg-zinc-900">
            {(["empathize", "define", "ideate", "prototype", "test"] as const).map((phase) => (
              <button
                key={phase}
                onClick={() => setCurrentPhase(phase)}
                className={`border-b-2 px-6 py-3 text-sm font-medium capitalize transition-colors ${
                  currentPhase === phase
                    ? "border-blue-500 text-white"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {phase}
              </button>
            ))}
          </div>

          {/* Canvas Area */}
          <div className="flex-1 overflow-auto bg-zinc-950 p-8">
            <div className="mx-auto max-w-5xl">
              {/* Phase Description */}
              <PhaseContent phaseId={currentPhase} />

              {/* Canvas */}
              <div className="rounded-lg border border-zinc-800 bg-white p-8 shadow-2xl">
                <div className="mb-4 flex items-center justify-between text-sm text-zinc-600">
                  <div>
                    Phase: <span className="font-semibold capitalize">{currentPhase}</span> |
                    Elements: <span className="font-semibold">{currentPhaseState.elements.length}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {selectedElementId && (
                      <button
                        onClick={handleDeleteElement}
                        className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                        title="Delete selected element (Del key)"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                        Delete
                      </button>
                    )}
                    {currentPhaseState.elements.length > 0 && (
                      <div className="text-xs text-zinc-500">
                        {selectedElementId
                          ? "Drag to move • Drag corners to resize • Del to delete"
                          : "Click an element to select it"}
                      </div>
                    )}
                  </div>
                </div>
                <div className="relative h-[600px] overflow-hidden rounded border-2 border-zinc-300">
                  {currentPhaseState.elements.length === 0 ? (
                    <div className="flex h-full items-center justify-center bg-zinc-50 text-zinc-400">
                      <div className="text-center">
                        <svg
                          className="mx-auto mb-4 h-16 w-16 text-zinc-300"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M4 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1v-3z"
                          />
                        </svg>
                        <p className="font-medium">Empty Canvas</p>
                        <p className="mt-2 text-sm">
                          Click shapes in the sidebar to add elements
                        </p>
                      </div>
                    </div>
                  ) : (
                    <Canvas
                      elements={currentPhaseState.elements}
                      selectedElementId={selectedElementId}
                      onSelectElement={handleSelectElement}
                      onUpdateElement={handleUpdateElement}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
