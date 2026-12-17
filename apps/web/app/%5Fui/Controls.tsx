'use client';

import { Checkbox, Input, Select, Textarea, Toggle } from '@phuong/ui';
import { useState } from 'react';

/** Các control có state của trang /_ui (cần client component). */
export function Controls() {
  const [on, setOn] = useState(true);
  return (
    <div className="grid max-w-[760px] gap-6 md:grid-cols-2">
      <Input label="Email" type="email" placeholder="you@phuong.ai" />
      <Input
        label="Password"
        type="password"
        defaultValue="secret-value"
        labelRight={<span className="text-[13px] text-accent">Forgot?</span>}
      />
      <Input label="With error" error="Something is wrong" defaultValue="bad value" />
      <Input label="With hint" hint="Helper text below the field" tone="bg" />
      <Select label="Category" defaultValue="llm">
        <option value="llm">LLM</option>
        <option value="cv">Computer Vision</option>
      </Select>
      <Textarea label="Excerpt" placeholder="Shown on the blog list" rows={3} />
      <Toggle
        checked={on}
        onChange={setOn}
        label="Public"
        hint="Anyone can read after publishing"
      />
      <Checkbox label="Remember this device for 30 days" defaultChecked />
    </div>
  );
}
