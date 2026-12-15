import { Camera, Database, MapPin, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { motion } from 'motion/react';
import { APP_INFO, type ThemeMode } from '../../utils/constants';
import { BrandLogo } from '../../components/common/BrandLogo';
import { VietnamFlag } from '../../components/common/VietnamFlag';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';

interface AboutScreenProps {
  theme: ThemeMode;
  onBack: () => void;
}

const HIGHLIGHTS = [
  {
    icon: UtensilsCrossed,
    title: 'Quản lý quán & món không giới hạn',
    desc: 'Lưu đa dạng danh mục cho mỗi quán, ghi chú hương vị, giá tiền, đánh giá sao và kỷ niệm từng lần ghé.',
  },
  {
    icon: Database,
    title: 'Sử dụng mượt mà không cần mạng',
    desc: 'Toàn bộ quán ăn, món ngon và hình ảnh được lưu ngay trên điện thoại, mở xem và ghi chú mọi lúc ngay cả khi không có Internet.',
  },
  {
    icon: Camera,
    title: 'Lưu giữ khoảnh khắc món ngon',
    desc: 'Chụp ảnh trực tiếp hoặc chọn nhiều ảnh từ thư viện cho cả quán lẫn từng món để xem lại trong Bộ sưu tập.',
  },
  {
    icon: MapPin,
    title: 'Bản đồ vệ tinh & Chỉ đường nhanh',
    desc: 'Chạm để chọn vị trí quán trực tiếp trên bản đồ và mở chỉ đường qua Google Maps chỉ với một chạm.',
  },
  {
    icon: ShieldCheck,
    title: 'Sao lưu & Khôi phục an toàn',
    desc: 'Đóng gói toàn bộ sổ tay cùng hình ảnh thành một tệp sao lưu duy nhất để cất giữ hoặc chuyển sang máy mới.',
  },
];

export function AboutScreen({ theme, onBack }: AboutScreenProps) {
  return (
    <motion.div
      className="sub-screen"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
    >
      <SubScreenHeader title="Giới thiệu" onBack={onBack} actions={<VietnamFlag />} />

      <div className="form-scroll">
        <section className="about-hero-block">
          <div className="settings-logo">
            <BrandLogo theme={theme} />
          </div>
          <p className="about-slogan">{APP_INFO.slogan}</p>
          <span className="about-version-pill">Phiên bản {APP_INFO.version}</span>
        </section>

        <section className="detail-card settings-detail-panel">
          <h2 className="settings-detail-title">Câu chuyện của ĂnNote</h2>
          <p className="settings-detail-text">
            Lấy cảm hứng từ câu cửa miệng <strong>“Ăn nốt”</strong> quen thuộc của người Việt, ĂnNote ra đời như một cuốn sổ tay ẩm thực cá nhân gọn nhẹ, ấm áp và đáng tin cậy — nơi bạn lưu lại mọi hàng quán ruột, ly trà sữa hợp vị hay món ăn đường phố đáng nhớ mà không cần đăng nhập hay chia sẻ công khai.
          </p>
        </section>

        <section className="settings-feature-list">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div className="settings-feature-item" key={item.title}>
                <div className="settings-feature-icon">
                  <Icon size={18} />
                </div>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </motion.div>
  );
}
