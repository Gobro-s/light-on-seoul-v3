// 방문객 화면이 쓰는 DB 줄의 모양. db/schema.sql과 맞춘다.
export type Artwork = {
  id: number;
  title: string;
  artist_name: string;
  medium: "이미지" | "영상";
  image_url: string;
  video_url: string | null;
  portfolio_url: string | null;
  description: { ko?: string; en?: string; ja?: string; zh?: string };
};

export type Surface = {
  id: number;
  alley: string;
  seq: number;
  stopped: boolean;
  artwork: Artwork | null;
};

export type Shop = {
  id: number;
  name: string;
  alley: string | null;
  discount: string | null;
  minutes: number;
  voucher: boolean;
  open: boolean;
};

export type Coupon = {
  id: string;
  surface_id: number;
  shop_id: number;
  claimed_at: string;
  used_at: string | null;
};
