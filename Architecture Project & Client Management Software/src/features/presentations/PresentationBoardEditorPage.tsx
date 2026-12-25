import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Plus, Save, Square, Trash2, Type, Palette, Image as ImageIcon, Download } from 'lucide-react';
import { db } from '@/database/db';
import type { PresentationBoardObject } from '@/types/entities';
import { Badge, Button, Card, Input, Label, PageHeader, Select } from '@/components/ui/primitives';
import { generateId } from '@/utils/format';

export const PresentationBoardEditorPage: React.FC = () => {
  const boards = useLiveQuery(() => db.presentationBoards.toArray(), []) ?? [];
  const [activeBoardId, setActiveBoardId] = useState<string>('');
  const [objects, setObjects] = useState<PresentationBoardObject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bgColor, setBgColor] = useState('#f8f8f6');

  const activeBoard = boards.find((b) => b.id === activeBoardId) ?? boards[0];

  useEffect(() => {
    if (activeBoard && activeBoard.id !== activeBoardId) {
      setActiveBoardId(activeBoard.id);
    }
  }, [activeBoard, activeBoardId]);

  useEffect(() => {
    if (activeBoard) {
      setObjects(activeBoard.objects ?? []);
      setBgColor(activeBoard.backgroundColor ?? '#f8f8f6');
      setSelectedId(null);
    }
  }, [activeBoard?.id]);

  const selectedObj = objects.find((o) => o.id === selectedId) ?? null;

  function addObject(type: PresentationBoardObject['type']) {
    const id = generateId();
    const base: PresentationBoardObject = {
      id,
      type,
      x: 60 + Math.round(Math.random() * 80),
      y: 120 + Math.round(Math.random() * 60),
      width: type === 'text' ? 260 : type === 'swatch' ? 120 : 180,
      height: type === 'text' ? 40 : type === 'swatch' ? 110 : 120,
      fill: type === 'swatch' ? '#b85c38' : type === 'rect' ? '#243b53' : '#ffffff',
      stroke: '#bfc9d1',
      color: type === 'rect' ? '#ffffff' : '#17212b',
      text:
        type === 'text'
          ? 'Architectural Heading'
          : type === 'swatch'
            ? 'Material Sample'
            : type === 'label'
              ? 'Design note / spatial observation...'
              : type === 'image-placeholder'
                ? 'IMAGE / DRAWING'
                : '',
      fontSize: type === 'text' ? 16 : 12,
      zIndex: objects.length + 1,
    };
    setObjects((prev) => [...prev, base]);
    setSelectedId(id);
  }

  function updateSelected(patch: Partial<PresentationBoardObject>) {
    if (!selectedId) return;
    setObjects((prev) => prev.map((o) => (o.id === selectedId ? { ...o, ...patch } : o)));
  }

  function deleteSelected() {
    if (!selectedId) return;
    setObjects((prev) => prev.filter((o) => o.id !== selectedId));
    setSelectedId(null);
  }

  async function saveBoard() {
    if (!activeBoard) return;
    await db.presentationBoards.update(activeBoard.id, {
      objects,
      backgroundColor: bgColor,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Board "${activeBoard.title}" saved to IndexedDB!`);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Architectural Presentation Board Editor"
        subtitle="Editable canvas for concept boards, material palettes, and client review sheets — persisted locally in IndexedDB."
        badge="Studio Canvas"
        actions={
          <>
            <Select
              value={activeBoard?.id ?? ''}
              onChange={(e) => setActiveBoardId(e.target.value)}
              className="h-8 text-xs w-56"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.boardRef} — {b.title}
                </option>
              ))}
            </Select>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Download className="h-3.5 w-3.5" /> Print / PDF
            </Button>
            <Button variant="primary" size="sm" onClick={saveBoard}>
              <Save className="h-3.5 w-3.5" /> Save Board
            </Button>
          </>
        }
      />

      {/* Toolbar */}
      <Card className="p-2.5 flex items-center justify-between gap-2 flex-wrap no-print">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => addObject('text')}>
            <Type className="h-3.5 w-3.5" /> Text
          </Button>
          <Button variant="outline" size="sm" onClick={() => addObject('rect')}>
            <Square className="h-3.5 w-3.5" /> Block
          </Button>
          <Button variant="outline" size="sm" onClick={() => addObject('swatch')}>
            <Palette className="h-3.5 w-3.5" /> Material Swatch
          </Button>
          <Button variant="outline" size="sm" onClick={() => addObject('label')}>
            <Plus className="h-3.5 w-3.5" /> Note Box
          </Button>
          <Button variant="outline" size="sm" onClick={() => addObject('image-placeholder')}>
            <ImageIcon className="h-3.5 w-3.5" /> Image Slot
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--text-secondary)]">Canvas BG:</span>
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="h-7 w-9 rounded border border-[var(--border)] cursor-pointer"
          />
          {activeBoard && <Badge variant="status">{activeBoard.approvalStatus}</Badge>}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Canvas */}
        <Card className="xl:col-span-3 p-4 overflow-x-auto blueprint-grid">
          <div
            className="relative mx-auto border border-[var(--border-strong)] shadow-lg"
            style={{ width: 800, height: 500, backgroundColor: bgColor }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setSelectedId(null);
            }}
          >
            {objects.map((obj) => {
              const isSel = obj.id === selectedId;
              return (
                <div
                  key={obj.id}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(obj.id);
                  }}
                  style={{
                    position: 'absolute',
                    left: obj.x,
                    top: obj.y,
                    width: obj.width,
                    height: obj.height,
                    zIndex: obj.zIndex,
                    backgroundColor: obj.type === 'text' ? 'transparent' : obj.fill,
                    border: isSel ? '2px solid #b85c38' : obj.stroke ? `1px solid ${obj.stroke}` : 'none',
                    color: obj.color ?? '#17212b',
                    fontSize: obj.fontSize ?? 12,
                    fontWeight: obj.fontWeight ?? '500',
                    cursor: 'pointer',
                    overflow: 'hidden',
                  }}
                  className="select-none rounded-[2px] flex flex-col justify-between"
                >
                  {obj.type === 'image-placeholder' && obj.imageUrl ? (
                    <img src={obj.imageUrl} alt={obj.text} className="w-full h-full object-cover" />
                  ) : obj.type === 'swatch' ? (
                    <div className="h-full flex flex-col">
                      <div className="flex-1" style={{ backgroundColor: obj.fill }} />
                      <div className="bg-white/95 text-[#17212b] text-[10px] font-medium px-2 py-1 truncate border-t border-black/10">
                        {obj.text}
                      </div>
                    </div>
                  ) : obj.type === 'label' ? (
                    <div className="p-2.5 leading-relaxed">{obj.text}</div>
                  ) : obj.type === 'text' ? (
                    <div className="leading-tight whitespace-nowrap">{obj.text}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Inspector */}
        <Card className="p-4 space-y-3 no-print">
          <h3 className="text-sm font-semibold border-b border-[var(--border)] pb-2">
            Object Inspector
          </h3>
          {!selectedObj ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Click any element on the presentation board to adjust its position, size, colour, or text.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="accent">{selectedObj.type}</Badge>
                <Button variant="danger" size="sm" onClick={deleteSelected}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </Button>
              </div>
              {selectedObj.type !== 'rect' && (
                <div>
                  <Label>Text / Caption</Label>
                  <Input
                    value={selectedObj.text ?? ''}
                    onChange={(e) => updateSelected({ text: e.target.value })}
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>X (px)</Label>
                  <Input type="number" value={selectedObj.x} onChange={(e) => updateSelected({ x: Number(e.target.value) })} />
                </div>
                <div>
                  <Label>Y (px)</Label>
                  <Input type="number" value={selectedObj.y} onChange={(e) => updateSelected({ y: Number(e.target.value) })} />
                </div>
                <div>
                  <Label>Width</Label>
                  <Input type="number" value={selectedObj.width} onChange={(e) => updateSelected({ width: Math.max(20, Number(e.target.value)) })} />
                </div>
                <div>
                  <Label>Height</Label>
                  <Input type="number" value={selectedObj.height} onChange={(e) => updateSelected({ height: Math.max(20, Number(e.target.value)) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Fill Colour</Label>
                  <input
                    type="color"
                    value={selectedObj.fill ?? '#ffffff'}
                    onChange={(e) => updateSelected({ fill: e.target.value })}
                    className="h-8 w-full rounded border border-[var(--border)] cursor-pointer"
                  />
                </div>
                <div>
                  <Label>Text Colour</Label>
                  <input
                    type="color"
                    value={selectedObj.color ?? '#17212b'}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                    className="h-8 w-full rounded border border-[var(--border)] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
