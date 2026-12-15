import { Camera, EyeOff, Globe, HardDrive, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { SubScreenHeader } from '../../components/layout/SubScreenHeader';

interface PrivacyPolicyScreenProps {
  onBack: () => void;
}

const PRIVACY_SECTIONS = [
  {
    icon: HardDrive,
    title: '1. Dữ liệu thuộc toàn quyền sở hữu của bạn',
    body: 'Mọi thông tin về quán ăn, món ngon, giá tiền, đánh giá, ghi chú và hình ảnh đều được lưu trực tiếp trên bộ nhớ thiết bị của bạn. ĂnNote hoạt động độc lập trên máy và không tự ý tải dữ liệu cá nhân lên máy chủ bên ngoài.',
  },
  {
    icon: EyeOff,
    title: '2. Không cần tài khoản, không theo dõi',
    body: 'Ứng dụng không yêu cầu đăng ký hay đăng nhập, không thu thập họ tên, số điện thoại, email hay thói quen sử dụng, và không chứa quảng cáo hay công cụ theo dõi từ bên thứ ba.',
  },
  {
    icon: Camera,
    title: '3. Quyền truy cập trên điện thoại',
    body: 'Quyền Máy ảnh và Thư viện ảnh chỉ được sử dụng khi bạn chủ động chụp hoặc chọn ảnh cho quán ăn và món ăn. Quyền Vị trí chỉ kích hoạt khi bạn nhấn định vị để xem vị trí hiện tại của mình trên bản đồ.',
  },
  {
    icon: Globe,
    title: '4. Kết nối Internet khi sử dụng bản đồ hoặc cập nhật',
    body: 'Khi thiết bị có mạng và bạn mở bản đồ để tìm đường hoặc chủ động bấm Kiểm tra cập nhật, ứng dụng chỉ gửi yêu cầu tối thiểu cần thiết để tải dữ liệu bản đồ và kiểm tra phiên bản phát hành mới nhất.',
  },
  {
    icon: Lock,
    title: '5. Chủ động sao lưu và xóa dữ liệu',
    body: 'Bạn có toàn quyền xuất bản sao lưu để cất giữ hoặc chuyển sang điện thoại khác, khôi phục lại bất cứ lúc nào, hoặc xóa vĩnh viễn toàn bộ dữ liệu ngay trong phần Cài đặt.',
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
