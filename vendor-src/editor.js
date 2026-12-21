import './editor.css';
import React, { useEffect, useImperativeHandle } from 'react';
import { BlockNoteSchema, createCodeBlockSpec, defaultBlockSpecs } from '@blocknote/core';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import { codeBlockOptions, syntaxHighlighter } from '@blocknote/code-block';

const pick = ['java', 'cpp', 'c', 'python', 'javascript', 'sql', 'text'];
const { video, audio, file, codeBlock, ...blocks } = defaultBlockSpecs;
const schema = BlockNoteSchema.create({
  blockSpecs: {
    ...blocks,
    codeBlock: createCodeBlockSpec({
      ...codeBlockOptions,
      defaultLanguage: 'java',
      supportedLanguages: Object.fromEntries(pick.filter((k) => codeBlockOptions.supportedLanguages[k])
        .map((k) => [k, codeBlockOptions.supportedLanguages[k]])),
    }),
  },
});

const plainText = (blocks) => blocks.map((b) => {
  const inline = (c) => Array.isArray(c) ? c.map((i) => i.text ?? inline(i.content)).join('')
    : c?.type === 'tableContent' ? c.rows.flatMap((r) => r.cells.map((x) => inline(x.content ?? x))).join(' ') : '';
  return [inline(b.content), b.children?.length ? plainText(b.children) : ''].filter(Boolean).join('\n');
}).filter(Boolean).join('\n');

export function BlockEditor({ initial, onChange, theme, uploadFile, apiRef }) {
  const editor = useCreateBlockNote({
    schema,
    initialContent: initial?.length ? initial : undefined,
    uploadFile,
    extensions: [syntaxHighlighter],
  });
  useImperativeHandle(apiRef, () => ({
    // Adds blocks at the end, reusing the trailing empty line if there is one.
    append(newBlocks) {
      const doc = editor.document;
      const last = doc[doc.length - 1];
      const empty = last.type === 'paragraph' && !last.content.length;
      if (empty) editor.replaceBlocks([last], newBlocks);
      else editor.insertBlocks(newBlocks, last, 'after');
      editor.focus();
    },
    focus: () => editor.focus(),
  }), [editor]);
  useEffect(() => editor.onChange(() => onChange(editor.document, plainText(editor.document))), [editor, onChange]);
  return React.createElement(BlockNoteView, { editor, theme });
}
