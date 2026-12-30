export type Band = 'FM' | 'AM';

export type ToneMode = 'warm' | 'clear';

export interface RadioStation {
  id: string;
  band: Band;
  frequency: number;
  unit: 'MHz' | 'kHz';
  name: string;
  shortName: string;
  subtitle: string;
  category: string;
  region: string;
  coverage: string;
  streamUrl: string;
  fallbackUrl?: string;
}

export const BAND_RANGE: Record<Band, {min: number; max: number; ticks: number[]; label: string}> = {
  FM: {
    min: 88,
    max: 108,
    ticks: [88, 92, 96, 100, 104, 108],
    label: 'MHz',
  },
  AM: {
    min: 530,
    max: 1600,
    ticks: [530, 700, 900, 1100, 1350, 1600],
    label: 'kHz',
  },
};

/**
 * 100% đài phát thanh Việt Nam — tất cả đường dẫn HLS (.m3u8) đã được kiểm tra phản hồi trực tiếp.
 */
export const RADIO_STATIONS: RadioStation[] = [
  // ===== BĂNG TẦN FM (9 đài) =====
  {
    id: 'fm-vov1',
    band: 'FM',
    frequency: 94.0,
    unit: 'MHz',
    name: 'VOV1 Thời sự',
    shortName: 'VOV1',
    subtitle: 'Bản tin thời sự, chính luận, bình luận trong nước và quốc tế',
    category: 'Tin tức · Thời sự',
    region: 'Toàn quốc',
    coverage: 'Phát sóng 24/7',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov1vov5Vietnamese.sdp_aac/playlist.m3u8',
  },
  {
    id: 'fm-vov2',
    band: 'FM',
    frequency: 96.5,
    unit: 'MHz',
    name: 'VOV2 Văn hóa - Xã hội',
    shortName: 'VOV2',
    subtitle: 'Đọc truyện đêm khuya, sức khỏe người cao tuổi và đời sống',
    category: 'Văn hóa · Đời sống',
    region: 'Toàn quốc',
    coverage: 'Phát sóng 24/7',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov2.sdp_aac/playlist.m3u8',
  },
  {
    id: 'fm-vov3',
    band: 'FM',
    frequency: 102.7,
    unit: 'MHz',
    name: 'VOV3 Âm nhạc',
    shortName: 'VOV3',
    subtitle: 'Ca nhạc dân ca, nhạc trữ tình và giải trí suốt cả ngày',
    category: 'Âm nhạc · Giải trí',
    region: 'Toàn quốc',
    coverage: 'Phát sóng 24/7',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov3.sdp_aac/playlist.m3u8',
  },
  {
    id: 'fm-vovgthn',
    band: 'FM',
    frequency: 91.0,
    unit: 'MHz',
    name: 'VOV Giao Thông Hà Nội',
    shortName: 'VOV GT HN',
    subtitle: 'Tình hình đường phố, thời tiết và âm nhạc khu vực Hà Nội',
    category: 'Giao thông · Thời tiết',
    region: 'Hà Nội',
    coverage: 'Miền Bắc',
    streamUrl: 'https://play.vovgiaothong.vn/live/gthn/playlist.m3u8',
  },
  {
    id: 'fm-vovgthcm',
    band: 'FM',
    frequency: 91.0,
    unit: 'MHz',
    name: 'VOV Giao Thông TP.HCM',
    shortName: 'VOV GT HCM',
    subtitle: 'Tình hình giao thông, tin đô thị và ca nhạc TP. Hồ Chí Minh',
    category: 'Giao thông · Thời tiết',
    region: 'TP.HCM',
    coverage: 'Miền Nam',
    streamUrl: 'https://play.vovgiaothong.vn/live/gthcm/playlist.m3u8',
  },
  {
    id: 'fm-vovgtmekong',
    band: 'FM',
    frequency: 90.0,
    unit: 'MHz',
    name: 'VOV Giao Thông Mekong',
    shortName: 'GT Mekong',
    subtitle: 'Tin tức miền Tây, nông nghiệp và đời sống vùng sông nước',
    category: 'Giao thông · Nông nghiệp',
    region: 'Miền Tây',
    coverage: 'ĐBSCL',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vovgtMeKong.sdp_aac/playlist.m3u8',
    fallbackUrl: 'https://play.vovgiaothong.vn/live/mekong3/playlist.m3u8',
  },
  {
    id: 'fm-vovgtduyenhai',
    band: 'FM',
    frequency: 93.5,
    unit: 'MHz',
    name: 'VOV Giao Thông Duyên Hải',
    shortName: 'GT Duyên Hải',
    subtitle: 'Giao thông, thời tiết biển và tin tức Hải Phòng, Quảng Ninh',
    category: 'Giao thông · Địa phương',
    region: 'Hải Phòng',
    coverage: 'Duyên hải Bắc Bộ',
    streamUrl: 'https://play.vovgiaothong.vn/live/duyenhai2/playlist.m3u8',
  },
  {
    id: 'fm-hungyen',
    band: 'FM',
    frequency: 92.7,
    unit: 'MHz',
    name: 'Đài PT-TH Hưng Yên',
    shortName: 'Hưng Yên',
    subtitle: 'Thời sự địa phương, chèo và dân ca đồng bằng Bắc Bộ',
    category: 'Địa phương · Dân ca',
    region: 'Hưng Yên',
    coverage: 'Đồng bằng Bắc Bộ',
    streamUrl: 'https://live.mediatech.vn/live/285b6e443bc30734725a940da8b0629655b/playlist.m3u8',
  },
  {
    id: 'fm-vov5',
    band: 'FM',
    frequency: 105.5,
    unit: 'MHz',
    name: 'VOV5 Đối ngoại',
    shortName: 'VOV5',
    subtitle: 'Bản tin tiếng Việt, văn hóa và câu chuyện quê hương',
    category: 'Đối ngoại · Tin tức',
    region: 'Toàn quốc',
    coverage: 'Phát sóng 24/7',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov5.sdp_aac/playlist.m3u8',
  },

  // ===== BĂNG TẦN AM / ĐỊA PHƯƠNG (6 đài) =====
  {
    id: 'am-vov1',
    band: 'AM',
    frequency: 675,
    unit: 'kHz',
    name: 'VOV1 Thời sự (AM)',
    shortName: 'VOV1 AM',
    subtitle: 'Sóng trung thời sự Đài Tiếng nói Việt Nam',
    category: 'Tin tức · Thời sự',
    region: 'Toàn quốc',
    coverage: 'Sóng trung AM',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov1vov5Vietnamese.sdp_aac/playlist.m3u8',
  },
  {
    id: 'am-vov2',
    band: 'AM',
    frequency: 549,
    unit: 'kHz',
    name: 'VOV2 Văn hóa (AM)',
    shortName: 'VOV2 AM',
    subtitle: 'Đọc truyện, sức khỏe gia đình và tư vấn đời sống',
    category: 'Văn hóa · Đời sống',
    region: 'Toàn quốc',
    coverage: 'Sóng trung AM',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov2.sdp_aac/playlist.m3u8',
  },
  {
    id: 'am-vov4',
    band: 'AM',
    frequency: 630,
    unit: 'kHz',
    name: 'VOV4 Tây Nguyên',
    shortName: 'VOV4',
    subtitle: 'Phát thanh tiếng dân tộc và đời sống khu vực Tây Nguyên',
    category: 'Dân tộc · Địa phương',
    region: 'Tây Nguyên',
    coverage: 'Khu vực Tây Nguyên',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov4.TayNguyen.sdp_aac/playlist.m3u8',
  },
  {
    id: 'am-mekong',
    band: 'AM',
    frequency: 711,
    unit: 'kHz',
    name: 'VOV GT Mekong (AM)',
    shortName: 'Mekong AM',
    subtitle: 'Nhịp sống, tin tức và giao thông miền Tây Nam Bộ',
    category: 'Giao thông · Miền Tây',
    region: 'Miền Tây',
    coverage: 'Sóng trung AM',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vovgtMeKong.sdp_aac/playlist.m3u8',
    fallbackUrl: 'https://play.vovgiaothong.vn/live/mekong3/playlist.m3u8',
  },
  {
    id: 'am-hungyen',
    band: 'AM',
    frequency: 828,
    unit: 'kHz',
    name: 'Đài Hưng Yên (PT)',
    shortName: 'Hưng Yên',
    subtitle: 'Chương trình phát thanh, nông nghiệp và văn nghệ địa phương',
    category: 'Địa phương · Dân ca',
    region: 'Hưng Yên',
    coverage: 'Đồng bằng Bắc Bộ',
    streamUrl: 'https://live.mediatech.vn/live/285b6e443bc30734725a940da8b0629655b/playlist.m3u8',
  },
  {
    id: 'am-vov5',
    band: 'AM',
    frequency: 1242,
    unit: 'kHz',
    name: 'VOV5 Việt Nam (AM)',
    shortName: 'VOV5 AM',
    subtitle: 'Bản tin tiếng Việt và thông tin văn hóa Việt Nam',
    category: 'Đối ngoại · Tin tức',
    region: 'Toàn quốc',
    coverage: 'Sóng trung AM',
    streamUrl: 'https://str.vov.gov.vn/vovlive/vov5.sdp_aac/playlist.m3u8',
  },
];

export function getStationsByBand(band: Band): RadioStation[] {
  return RADIO_STATIONS.filter((station) => station.band === band);
}

export function formatFrequency(station: RadioStation): string {
  return station.band === 'FM' ? station.frequency.toFixed(1) : String(Math.round(station.frequency));
}

export function getDialPercent(station: RadioStation): number {
  const {min, max} = BAND_RANGE[station.band];
  const clamped = Math.max(min, Math.min(max, station.frequency));
  return ((clamped - min) / (max - min)) * 100;
}
