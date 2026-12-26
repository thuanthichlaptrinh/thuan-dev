import type { ReactNode } from 'react';
import { Corners, D, Diamond, Disc, EdgeDiamonds, G, S, Spin, Square, Star, W } from './shapes';

export interface Motif {
  ground: string;
  art: ReactNode;
}

const LEAF = 'M48 48C36 38 36 22 48 10C60 22 60 38 48 48Z';

/** Tam giác Sierpinski hai tầng, đỉnh ở tâm gạch. */
function sierpinski(ax: number, ay: number, w: number, depth: number): string {
  if (depth === 0) return `M${ax} ${ay}L${ax - w / 2} ${ay - w / 2}H${ax + w / 2}Z`;
  const h = w / 2;
  return [
    sierpinski(ax, ay, h, depth - 1),
    sierpinski(ax - h / 2, ay - h / 2, h, depth - 1),
    sierpinski(ax + h / 2, ay - h / 2, h, depth - 1),
  ].join('');
}

function ticket(y: number): string {
  return `M18 ${y}H78V${y + 5}A4 4 0 0 0 78 ${y + 13}V${y + 18}H18V${y + 13}A4 4 0 0 0 18 ${y + 5}Z`;
}

const link = (cx: number) => ({ x: cx - 31, y: 31, width: 62, height: 34, rx: 17, fill: 'none' });
const linkOver = (cx: number) => `M${cx} 31H${cx + 14}A17 17 0 0 1 ${cx + 31} 48`;

export const MOTIFS: Record<string, Motif> = {
  // Đá góc: hoa bốn cánh cổ điển trên nền vuông vững
  'nen-tang': {
    ground: G,
    art: (
      <>
        <Corners outer={S} inner={D} />
        <Star r={42} fill={S} />
        <Spin n={4} from={45} render={() => <path d={LEAF} fill={G} />} />
        <Spin n={4} render={() => <path d={LEAF} fill={D} />} />
        <Disc r={8} fill={W} />
      </>
    ),
  },
  // Bốn ô cùng cỡ, mỗi ô một ruột khác, thay qua lại được
  strategy: {
    ground: S,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <Disc x={31} y={31} r={15} fill={D} />
        <Disc x={65} y={31} r={15} fill={G} />
        <Disc x={65} y={65} r={15} fill={D} />
        <Disc x={31} y={65} r={15} fill={G} />
        <Disc x={31} y={31} r={7} fill={S} />
        <Diamond x={65} y={31} r={10} fill={W} />
        <Square x={65} y={65} r={6.5} fill={S} />
        <path d="M31 55L40 71H22Z" fill={W} />
        <EdgeDiamonds r={9} fill={D} />
        <Diamond r={8} fill={W} />
      </>
    ),
  },
  // Một tâm phát ra tám cánh
  observer: {
    ground: G,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Spin n={8} render={(i) => <path d="M48 44C39 32 40 18 48 7C56 18 57 32 48 44Z" fill={i % 2 ? S : W} />} />
        <Disc r={14} fill={G} />
        <Disc r={10} fill={D} />
        <Disc r={4} fill={W} />
      </>
    ),
  },
  // Khuôn ở giữa có lòng hình thoi, đúc ra bốn hình thoi giống lòng khuôn
  'factory-method': {
    ground: D,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <Spin n={4} render={() => <Diamond y={14} r={11} fill={S} />} />
        <Square r={21} fill={G} />
        <Diamond r={16} fill={W} />
        <Diamond r={11} fill={D} />
      </>
    ),
  },
  // Xếp từng hàng gạch, viên đỉnh đặt sau cùng
  builder: {
    ground: S,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <path d="M17 82H46V96H17ZM50 82H79V96H50Z" fill={D} />
        <path d="M18 65H34V79H18ZM38 65H58V79H38ZM62 65H78V79H62Z" fill={G} />
        <path d="M26 48H46V62H26ZM50 48H70V62H50Z" fill={D} />
        <path d="M34 31H62V45H34Z" fill={G} />
        <path d="M48 7L61 28H35Z" fill={W} />
      </>
    ),
  },
  // Lõi ở giữa, mỗi lớp bọc thêm một vỏ
  decorator: {
    ground: G,
    art: (
      <>
        <Corners outer={S} inner={G} />
        <Spin n={8} render={() => <Disc y={18} r={12} fill={D} />} />
        <Disc r={33} fill={D} />
        <Disc r={29} fill={S} />
        <Spin n={8} from={22.5} render={() => <Disc y={29} r={5} fill={G} />} />
        <Disc r={21} fill={G} />
        <Star r={18} fill={W} />
        <Disc r={7} fill={D} />
      </>
    ),
  },
  // Đầu vuông và đầu tròn khớp nhau qua miếng giữa
  adapter: {
    ground: W,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <path d="M0 23H31V38H17V58H31V73H0Z" fill={G} />
        <path d="M34 23H62V38.5A12 12 0 1 1 62 57.5V73H34V55H20V41H34Z" fill={D} />
        <path d="M96 23H65V33.6A15.2 15.2 0 1 1 65 62.4V73H96Z" fill={G} />
        <Diamond r={8} fill={S} />
        <EdgeDiamonds r={14} fill={S} sides={2} />
      </>
    ),
  },
  // Một huy hiệu duy nhất
  singleton: {
    ground: D,
    art: (
      <>
        <Corners outer={G} inner={D} />
        <Star r={30} fill={W} />
        <Disc r={16} fill={G} />
        <Disc r={7} fill={W} />
      </>
    ),
  },
  // Khung và các bước giữ nguyên, một bước để trống cho class con
  'template-method': {
    ground: G,
    art: (
      <>
        <Corners outer={S} inner={D} />
        <path d="M20 8H76V88H20Z" fill={D} />
        <path d="M26 14H70V27H26ZM26 31H70V44H26ZM26 69H70V82H26Z" fill={S} />
        <Diamond x={34} y={56.5} r={8} fill={W} />
        <Diamond x={48} y={56.5} r={8} fill={W} />
        <Diamond x={62} y={56.5} r={8} fill={W} />
      </>
    ),
  },
  // Trạng thái này xoay sang trạng thái kế tiếp
  state: {
    ground: S,
    art: (
      <>
        <Corners outer={G} inner={W} />
        <Spin
          n={4}
          render={(i) => (
            <path d="M48 48A19 19 0 0 1 48 10A38 38 0 0 1 86 48A19 19 0 0 0 48 48Z" fill={[D, G, D, W][i]} />
          )}
        />
        <Spin n={4} render={(i) => <Disc y={29} x={60} r={4.5} fill={[S, W, S, G][i]} />} />
      </>
    ),
  },
  // Phiếu lệnh xếp chồng: hoàn tác, chạy, làm lại
  command: {
    ground: D,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <path d={ticket(18)} fill={G} />
        <path d={ticket(39)} fill={W} />
        <path d={ticket(60)} fill={G} />
        <path d="M40 27L54 20V34Z" fill={W} />
        <Diamond r={7} fill={D} />
        <path d="M56 69L42 62V76Z" fill={W} />
        <EdgeDiamonds r={12} fill={S} sides={2} />
      </>
    ),
  },
  // Một cửa lớn che nhiều mảnh nhỏ phía sau
  facade: {
    ground: G,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Disc x={29} y={11} r={6} fill={S} />
        <Square x={48} y={11} r={5.5} fill={S} />
        <Disc x={67} y={11} r={6} fill={S} />
        {[27, 45, 63].map((y, i) => (
          <g key={y}>
            {i === 1 ? <Disc x={11} y={y} r={6} fill={S} /> : <Diamond x={11} y={y} r={7.5} fill={S} />}
            {i === 1 ? <Disc x={85} y={y} r={6} fill={S} /> : <Diamond x={85} y={y} r={7.5} fill={S} />}
          </g>
        ))}
        <path d="M22 96V50A26 26 0 0 1 74 50V96Z" fill={W} />
        <path d="M31 96V51A17 17 0 0 1 65 51V96Z" fill={D} />
        <path d="M39 96V54A9 9 0 0 1 57 54V96Z" fill={G} />
        <Diamond y={72} r={6} fill={W} />
      </>
    ),
  },
  // Tấm khiên đứng trước object thật
  proxy: {
    ground: S,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Spin n={4} render={() => <path d="M48 48C26 36 30 12 48 3C66 12 70 36 48 48Z" fill={G} />} />
        <Spin n={4} from={45} render={() => <path d="M48 48C38 38 38 20 48 8C58 20 58 38 48 48Z" fill={G} />} />
        <path d="M23 21H73V46C73 62 62 73 48 80C34 73 23 62 23 46Z" fill={S} />
        <path d="M27 25H48V75.5C36 69 27 60 27 46Z" fill={D} />
        <path d="M69 25H48V75.5C60 69 69 60 69 46Z" fill={W} />
        <path d="M48 38A9 9 0 0 0 48 56Z" fill={W} />
        <path d="M48 38A9 9 0 0 1 48 56Z" fill={D} />
      </>
    ),
  },
  // Tam giác lớn gồm các tam giác nhỏ cùng hình
  composite: {
    ground: W,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Spin n={4} render={(i) => <path d={sierpinski(48, 47, 72, 2)} fill={i % 2 ? G : D} />} />
      </>
    ),
  },
  // Mắt xích móc nhau, nối sang cả viên bên cạnh
  'chain-of-responsibility': {
    ground: D,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <EdgeDiamonds r={15} fill={G} sides={2} />
        <rect {...link(0)} stroke={S} strokeWidth={9} />
        <rect {...link(96)} stroke={S} strokeWidth={9} />
        <rect {...link(48)} stroke={D} strokeWidth={13} />
        <rect {...link(48)} stroke={W} strokeWidth={9} />
        <path d={linkOver(0)} stroke={D} strokeWidth={13} fill="none" />
        <path d={linkOver(0)} stroke={S} strokeWidth={9} fill="none" />
        <g transform="rotate(180 48 48)">
          <path d={linkOver(0)} stroke={D} strokeWidth={13} fill="none" />
          <path d={linkOver(0)} stroke={S} strokeWidth={9} fill="none" />
        </g>
      </>
    ),
  },
  // Con trỏ đi lần lượt quanh vòng hạt
  iterator: {
    ground: S,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <Disc r={40} fill={W} />
        <Spin n={10} render={(i) => <Disc y={18} r={i === 0 ? 9 : 6.5} fill={i === 0 || i > 6 ? D : G} />} />
        <Disc y={52} r={14} fill={D} />
        <path d="M48 29L61 48H35Z" fill={D} />
        <Disc y={52} r={6} fill={W} />
      </>
    ),
  },
  // Hai bộ cùng hình, khác tông
  'abstract-factory': {
    ground: S,
    art: (
      <>
        <path d="M48 0H96V96H48Z" fill={D} />
        <Corners outer={G} inner={W} />
        <Disc x={25} y={31} r={12} fill={D} />
        <Square x={25} y={65} r={11} fill={D} />
        <Disc x={71} y={31} r={12} fill={S} />
        <Square x={71} y={65} r={11} fill={S} />
        <Disc x={25} y={31} r={5} fill={S} />
        <Square x={25} y={65} r={4.5} fill={S} />
        <Disc x={71} y={31} r={5} fill={D} />
        <Square x={71} y={65} r={4.5} fill={D} />
        <path d="M48 0L58 10L48 20L38 10ZM48 38L58 48L48 58L38 48ZM48 76L58 86L48 96L38 86Z" fill={G} />
      </>
    ),
  },
  // Hai bờ độc lập, nối bằng một nhịp cầu
  bridge: {
    ground: G,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <path d="M0 20A28 28 0 0 1 0 76Z" fill={S} />
        <path d="M96 20A28 28 0 0 0 96 76Z" fill={W} />
        <path d="M0 38A10 10 0 0 1 0 58Z" fill={G} />
        <path d="M96 38A10 10 0 0 0 96 58Z" fill={G} />
        <path d="M14 30H82V70H71A23 23 0 0 0 25 70H14Z" fill={D} />
        <Diamond x={24} y={40} r={5} fill={W} />
        <Diamond x={48} y={38.5} r={5} fill={W} />
        <Diamond x={72} y={40} r={5} fill={W} />
        <EdgeDiamonds r={14} fill={S} sides={2} />
      </>
    ),
  },
  // Mọi nhánh đều về trung tâm, các đầu nhánh không nối nhau
  mediator: {
    ground: G,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Spin
          n={8}
          render={(i) => (
            <>
              <path d="M45.5 14H50.5V48H45.5Z" fill={W} />
              {i % 2 ? <Square y={15} r={6} fill={S} /> : <Disc y={13} r={8} fill={W} />}
            </>
          )}
        />
        <Disc r={18} fill={W} />
        <Disc r={14} fill={D} />
        <Diamond r={8} fill={S} />
      </>
    ),
  },
  // Các bản chụp xếp lớp, bản mới nhất nằm trên
  memento: {
    ground: D,
    art: (
      <>
        <Corners outer={G} inner={S} />
        <Square x={62} y={34} r={20} fill={G} />
        <Square x={55} y={41} r={22} fill={D} />
        <Square x={55} y={41} r={20} fill={S} />
        <Square x={48} y={48} r={22} fill={D} />
        <Square x={41} y={55} r={24} fill={D} />
        <Square x={41} y={55} r={22} fill={W} />
        <Square x={41} y={55} r={16} fill={G} />
        <Star x={41} y={55} r={12} fill={W} />
      </>
    ),
  },
  // Bản gốc và bản sao giống hệt
  prototype: {
    ground: S,
    art: (
      <>
        <g transform="rotate(90 48 48)">
          {[0, 180].map((a) => (
            <g key={a} transform={`rotate(${a} 48 48)`}>
              <path d="M0 0H40A40 40 0 0 1 0 40Z" fill={G} />
              <path d="M0 0H31A31 31 0 0 1 0 31Z" fill={S} />
              <path d="M0 0H24A24 24 0 0 1 0 24Z" fill={G} />
            </g>
          ))}
        </g>
        <Corners outer={W} inner={D} />
        {[32, 64].map((c) => (
          <g key={c}>
            <Star x={c} y={c} r={21} fill={D} />
            <Disc x={c} y={c} r={9} fill={W} />
            <Disc x={c} y={c} r={4} fill={D} />
          </g>
        ))}
      </>
    ),
  },
  // Rất nhiều bản của cùng một hình nhỏ
  flyweight: {
    ground: W,
    art: (
      <>
        <Corners outer={D} inner={S} />
        {Array.from({ length: 36 }, (_, i) => {
          const cx = i % 6;
          const cy = Math.floor(i / 6);
          if ((cx === 0 || cx === 5) && (cy === 0 || cy === 5)) return null;
          return <Diamond key={i} x={8 + cx * 16} y={8 + cy * 16} r={7} fill={(cx + cy) % 2 ? G : D} />;
        })}
      </>
    ),
  },
  // Một lối đi ghé qua từng loại hình
  visitor: {
    ground: S,
    art: (
      <>
        <Corners outer={D} inner={S} />
        <Disc x={22} y={63} r={16} fill={G} />
        <Diamond x={48} y={33} r={21} fill={G} />
        <Square x={74} y={63} r={14} fill={G} />
        <path
          d="M0 48C10 48 10 63 22 63C38 63 32 33 48 33C64 33 58 63 74 63C86 63 86 48 96 48"
          stroke={D}
          strokeWidth={7}
          fill="none"
        />
        <Disc x={22} y={63} r={6} fill={W} />
        <Disc x={48} y={33} r={6} fill={W} />
        <Disc x={74} y={63} r={6} fill={W} />
      </>
    ),
  },
  // Cây biểu thức: gốc chia nhánh xuống các lá
  interpreter: {
    ground: G,
    art: (
      <>
        <Corners outer={S} inner={D} />
        <path
          d="M48 18V34H27V54M48 34H69V54M27 54H15V78M27 54H37V78M69 54H59V78M69 54H81V78"
          stroke={W}
          strokeWidth={5}
          fill="none"
        />
        <Diamond y={19} r={14} fill={D} />
        <Disc x={27} y={52} r={9} fill={D} />
        <Disc x={69} y={52} r={9} fill={D} />
        {[15, 37, 59, 81].map((x) => (
          <Square key={x} x={x} y={76} r={6.5} fill={S} />
        ))}
      </>
    ),
  },
};

/** Dùng cho các trang hướng dẫn không có hình riêng. */
export const FALLBACK: Motif = {
  ground: S,
  art: (
    <>
      <Corners outer={G} inner={W} />
      <EdgeDiamonds r={24} fill={D} />
      <Diamond r={24} fill={G} />
      <Star r={13} fill={W} />
    </>
  ),
};
