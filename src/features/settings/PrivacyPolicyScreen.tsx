import { Camera, EyeOff, Globe, HardDrive, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';

interface PrivacyPolicyScreenProps {
  onBack: () => void;
}

const PRIVACY_SECTIONS = [
  {
    icon: HardDrive,
    title: '1. Dữ liệu lưu hoàn toàn trên thiết bị',
    body: 'Tất cả danh sách quán ăn, món ăn, giá tiền, đánh giá, ghi chú và hình ảnh được lưu cục bộ trong SQLite và thư mục nội bộ của ứng dụng trên điện thoại của bạn. ĂnNote hoạt động offline-first và không đồng bộ lên máy chủ riêng.',
  },
  {
    icon: EyeOff,
    title: '2. Không tài khoản, không theo dõi',
    body: 'Ứng dụng không yêu cầu đăng nhập, không thu thập họ tên, số điện thoại, email hay lịch sử hành vi, và không tích hợp quảng cáo hay công cụ phân tích bên thứ ba.',
  },
  {
    icon: Camera,
    title: '3. Quyền truy cập Máy ảnh, Ảnh & Vị trí',
    body: 'Quyền Máy ảnh / Thư viện ảnh chỉ được sử dụng khi bạn chủ động chụp hoặc chọn ảnh cho quán/món. Quyền Vị trí (GPS) chỉ được kích hoạt khi bạn bấm nút định vị trên bản đồ để lấy tọa độ hiện tại.',
  },
  {
    icon: Globe,
    title: '4. Kết nối mạng tùy chọn',
    body: 'Khi thiết bị có Internet và bạn mở Bản đồ hoặc bấm Kiểm tra cập nhật, ứng dụng chỉ gửi truy vấn cần thiết tới dịch vụ bản đồ mở (OpenStreetMap / Esri / Nominatim / Photon) hoặc kiểm tra phiên bản phát hành trên GitHub Releases.',
  },
  {
    icon: Lock,
    title: '5. Toàn quyền kiểm soát dữ liệu',
    body: 'Bạn có toàn quyền xuất toàn bộ dữ liệu ra file .zip để tự lưu trữ, khôi phục lại bất cứ lúc nào hoặc xóa vĩnh viễn mọi dữ liệu ngay trong phần Cài đặt.',
  },
];

export function PrivacyPolicyScreen({ onBack }: PrivacyPolicyScreenProps) {
  return (
    <motion.div
      className="sub-screen"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
    >
      <SubScreenHeader title="Chính sách bảo mật" onBack={onBack} />

      <div className="form-scroll">
        <section className="settings-feature-list">
          {PRIVACY_SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div className="settings-feature-item" key={item.title}>
                <div className="settings-feature-icon">
                  <Icon size={18} />
                </div>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </motion.div>
  );
}
