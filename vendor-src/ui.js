// Re-exported so the app itself needs no build step.
import React from 'react';
import { createRoot } from 'react-dom/client';
import htm from 'htm';
export const html = htm.bind(React.createElement);
export { React, createRoot };
export {
  useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore, useLayoutEffect, memo, lazy, Suspense, Fragment,
} from 'react';
export {
  Sun, Moon, ListChecks, RotateCcw, NotebookPen, ChartNoAxesColumn, Settings, Search, Plus, Check, ChevronRight, ChevronLeft,
  ChevronDown, X, Trash2, ExternalLink, RefreshCw, Flame, CalendarDays, ArrowRight, Play, BookOpen, Repeat, FileText,
  Maximize2, Menu, Download, Sparkles, CircleAlert, CornerDownLeft,
} from 'lucide-react';
