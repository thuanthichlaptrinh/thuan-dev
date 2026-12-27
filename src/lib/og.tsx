import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { ReactNode } from 'react';
import { type Box, faces } from '@/components/home/city/iso';
import { modelOf } from '@/components/home/city/models';
import { getLessons } from './content';
import type { Group, TopicId } from './types';

export const OG_SIZE = { width: 1200, height: 630 };

const FONT_DIR = join(process.cwd(), 'src/assets/fonts');
const [heading, body] = await Promise.all([
  readFile(join(FONT_DIR, 'BricolageGrotesque-ExtraBold.ttf')),
  readFile(join(FONT_DIR, 'BeVietnamPro-Medium.ttf')),
]);

/** Trình tạo ảnh không đọc được biến CSS, nên màu bản tối chép lại từ globals.css. */
const COLORS: Record<Group, string> = {
  creational: '#d99a30',
  structural: '#4d8bd8',
  behavioral: '#d2606f',
  foundation: '#46988a',
  data: '#4d8bd8',
  scaling: '#d99a30',
  reliability: '#d2606f',
  case: '#9a7dd6',
  application: '#d99a30',
  operations: '#d2606f',
  query: '#4d8bd8',
  modeling: '#d99a30',
  performance: '#46988a',
  concurrency: '#d2606f',
  administration: '#d99a30',
  nosql: '#9a7dd6',
  guide: '#46988a',
};
export const BRAND = '#e1462a';
export const groupColor = (group: Group) => COLORS[group];

const NEUTRAL = { top: '#6a6963', left: '#4a4945', right: '#353432' };

function shade(hex: string, amount: number) {
  const channels = [1, 3, 5].map((at) => Math.round(parseInt(hex.slice(at, at + 2), 16) * amount));
  return `rgb(${channels.join(',')})`;
}

/** Mô hình khối của một bài, vẽ bằng màu cố định. */
export function OgModel({ boxes, color, size }: { boxes: Box[]; color: string; size: number }) {
  const accent = { top: color, left: shade(color, 0.76), right: shade(color, 0.54) };
  return (
    <svg width={size} height={size} viewBox="-42 -32 84 84">
      {boxes.flatMap((box, index) => {
        const face = faces(box);
        const fill = box.accent ? accent : NEUTRAL;
        return (['left', 'right', 'top'] as const).map((side) => (
          <path key={`${index}-${side}`} d={face[side]} fill={fill[side]} stroke={fill[side]} strokeWidth={0.3} />
        ));
      })}
    </svg>
  );
}

const FEATURED: Record<TopicId, string[]> = {
  'design-pattern': ['strategy', 'singleton', 'bridge', 'builder', 'composite', 'observer', 'memento', 'adapter', 'prototype'],
  'system-design': ['load-balancer', 'cache', 'message-queue', 'database-va-index', 'sharding', 'replication', 'slo-va-giam-sat', 'dat-ve', 'chat'],
  backend: ['server-khong-framework', 'thiet-ke-bang', 'to-chuc-code', 'cookie-va-cors', 'orm-va-n-cong-1', 'kiem-tra-dau-vao', 'dang-nhap-va-phan-quyen', 'test-voi-database-that', 'dua-len-may-chu'],
  'co-so-du-lieu': ['co-so-du-lieu-la-gi', 'mo-hinh-erd', 'index-b-tree', 'join', 'lock-va-deadlock', 'window-function', 'replication', 'luu-tren-dia', 'nosql-la-gi'],
};

/** Tối đa chín mô hình xếp lưới, dùng cho trang không gắn với một bài cụ thể. */
export function OgCollage({ topic }: { topic: TopicId }) {
  const groups = new Map(getLessons(topic).map(({ slug, group }) => [slug, group]));
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', width: 450 }}>
      {FEATURED[topic].map((slug) => (
        <div key={slug} style={{ display: 'flex', padding: 12 }}>
          <OgModel boxes={modelOf({ topic, slug })} color={groupColor(groups.get(slug) ?? 'guide')} size={126} />
        </div>
      ))}
    </div>
  );
}

interface CardProps {
  label: string;
  labelColor: string;
  title: string;
  description: string;
  art: ReactNode;
}

/** Ảnh hiện ra khi chia sẻ link lên mạng xã hội. */
export function ogCard({ label, labelColor, title, description, art }: CardProps) {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#181817', color: '#ededec', fontFamily: 'Body', padding: '64px 0 64px 72px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 640, height: '100%' }}>
          <div style={{ display: 'flex', fontFamily: 'Heading', fontSize: 38, letterSpacing: -1 }}>
            <span style={{ color: BRAND }}>{'<'}</span>
            <span>Thuan</span>
            <span style={{ color: BRAND }}>/</span>
            <span>Dev</span>
            <span style={{ color: BRAND }}>{'>'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
            <div style={{ display: 'flex', fontSize: 28, color: labelColor }}>{label}</div>
            <div style={{ display: 'flex', fontFamily: 'Heading', fontSize: title.length > 18 ? 72 : 88, lineHeight: 1.08, letterSpacing: -2, marginTop: 10 }}>
              {title}
            </div>
            <div style={{ display: 'flex', fontSize: 30, lineHeight: 1.45, color: '#b3b1ac', marginTop: 24 }}>{description}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>{art}</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Heading', data: heading, weight: 800, style: 'normal' },
        { name: 'Body', data: body, weight: 500, style: 'normal' },
      ],
    },
  );
}
