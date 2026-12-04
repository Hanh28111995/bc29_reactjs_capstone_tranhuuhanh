import React, { useState } from "react";
import {
  Alert,
  Button,
  Empty,
  InputNumber,
  List,
  notification,
  Spin,
  Tabs,
  Tag,
  Typography,
} from "antd";
import {
  CalendarOutlined,
  ShoppingCartOutlined,
  GiftOutlined,
  EnvironmentOutlined,
  HeartOutlined,
  StarFilled,
  CrownOutlined,
} from "@ant-design/icons";
import { useSelector } from "react-redux";
import { useAsync, useAsyncMutation } from "hooks/useAsync";
import { fetchFavoriteProfileAPI, fetchRedeemPointsAPI } from "services/customer";
import { fetchCouponListAPI } from "services/coupon";
import "./Membership.scss";

const MEMBERSHIP_LEVELS = ["Bronze", "Silver", "Gold", "Platinum"];

const getReferenceLabel = (value, fields) => {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (!value || typeof value !== "object") return "";

  const label = fields.map((field) => value[field]).find(Boolean);
  return label ? String(label) : String(value._id || value.id || "");
};

function ProfileListTab({ items, emptyDescription, getTitle }) {
  if (!Array.isArray(items) || items.length === 0) {
    return <Empty description={emptyDescription} />;
  }

  return (
    <List
      dataSource={items}
      renderItem={(item, index) => (
        <List.Item key={item?._id || item?.id || index}>
          <Typography.Text>{getTitle(item, index)}</Typography.Text>
        </List.Item>
      )}
    />
  );
}

function MembershipDashboard({
  profile,
  pointsToRedeem,
  setPointsToRedeem,
  onRedeem,
  redeeming,
}) {
  const membershipLevel = profile?.membershipLevel;
  const points = Number(profile?.loyaltyPoints);
  const hasPoints =
    profile?.loyaltyPoints !== null &&
    profile?.loyaltyPoints !== undefined &&
    Number.isFinite(points);
  const redeemValue = Number.isInteger(pointsToRedeem)
    ? pointsToRedeem * 1000
    : 0;
  const canRedeem =
    hasPoints &&
    Number.isInteger(pointsToRedeem) &&
    pointsToRedeem >= 1 &&
    pointsToRedeem <= points;

  return (
    <div className="membership-dashboard">
      <section className="membership-panel membership-tier-panel">
        <div className="membership-panel-heading">
          <span className="membership-panel-icon">
            <CrownOutlined />
          </span>
          <div>
            <span className="membership-eyebrow">HẠNG THÀNH VIÊN</span>
            <Typography.Title level={4}>Hành trình của bạn</Typography.Title>
          </div>
        </div>
        <div className="membership-current-tier">
          <span>Hạng hiện tại</span>
          <strong>{membershipLevel || "Chưa xếp hạng"}</strong>
        </div>
        <div className="membership-tier-list">
          {MEMBERSHIP_LEVELS.map((level) => (
            <Tag
              className={level === membershipLevel ? "is-current" : ""}
              key={level}
            >
              {level}
            </Tag>
          ))}
        </div>
        <Typography.Text className="membership-tier-note">
          Các hạng thành viên: Bronze, Silver, Gold và Platinum.
        </Typography.Text>
      </section>

      <section className="membership-panel membership-redeem-panel">
        <div className="membership-panel-heading">
          <span className="membership-panel-icon redeem-icon">
            <GiftOutlined />
          </span>
          <div>
            <span className="membership-eyebrow">ĐỔI ĐIỂM</span>
            <Typography.Title level={4}>Nhận coupon ưu đãi</Typography.Title>
          </div>
        </div>
        <Typography.Paragraph>
          1 điểm tương đương 1.000 VND coupon. Coupon sử dụng một lần và có hiệu
          lực trong 30 ngày.
        </Typography.Paragraph>
        <div className="membership-redeem-controls">
          <InputNumber
            min={1}
            max={hasPoints ? points : undefined}
            precision={0}
            size="large"
            placeholder="Nhập số điểm muốn đổi"
            value={pointsToRedeem}
            onChange={setPointsToRedeem}
            disabled={!hasPoints || points < 1 || redeeming}
          />
          <Button
            type="primary"
            size="large"
            loading={redeeming}
            disabled={!canRedeem}
            onClick={onRedeem}
          >
            <GiftOutlined /> Đổi điểm
          </Button>
        </div>
        <div className="membership-redeem-summary">
          <span>Giá trị coupon ước tính</span>
          <strong>
            {Number.isInteger(pointsToRedeem) && pointsToRedeem > 0
              ? `${redeemValue.toLocaleString("vi-VN")} VND`
              : "Chọn số điểm"}
          </strong>
        </div>
      </section>
    </div>
  );
}

function Membership({
  profile,
  coupons,
  couponLoading,
  couponError,
  refetchCoupons,
  onRedeem,
  redeeming,
  pointsToRedeem,
  setPointsToRedeem,
}) {
  const couponTabContent = couponLoading ? (
    <div style={{ display: "flex", justifyContent: "center", padding: 32 }}>
      <Spin />
    </div>
  ) : couponError ? (
    <Alert
      type="error"
      showIcon
      message="Không thể tải mã giảm giá"
      description={couponError?.response?.data?.message || couponError?.message}
      action={<Button onClick={() => refetchCoupons()}>Thử lại</Button>}
    />
  ) : (
    <ProfileListTab
      items={coupons}
      emptyDescription="Bạn chưa có mã giảm giá."
      getTitle={(coupon) =>
        getReferenceLabel(coupon, ["code", "couponCode", "name"]) ||
        "Mã giảm giá"
      }
    />
  );
  const items = [
    {
      key: "events",
      label: (
        <>
          <CalendarOutlined /> Sự kiện
        </>
      ),
      children: <Empty description="Chưa có sự kiện riêng tư dành cho thành viên." />,
    },
    {
      key: "cinemas",
      label: (
        <>
          <EnvironmentOutlined /> Rạp yêu thích
        </>
      ),
      children: (
        <ProfileListTab
          items={profile?.favoriteCinemas}
          emptyDescription="Bạn chưa có rạp yêu thích."
          getTitle={(cinema) =>
            getReferenceLabel(cinema, ["branch", "cinemaName", "name"]) ||
            "Rạp chiếu phim"
          }
        />
      ),
    },
    {
      key: "movies",
      label: (
        <>
          <HeartOutlined /> Phim yêu thích
        </>
      ),
      children: (
        <ProfileListTab
          items={profile?.favoriteMovies}
          emptyDescription="Bạn chưa có phim yêu thích."
          getTitle={(movie) =>
            getReferenceLabel(movie, ["title", "tenPhim", "name"]) || "Phim"
          }
        />
      ),
    },
    {
      key: "coupons",
      label: (
        <>
          <GiftOutlined /> Ưu đãi của tôi
        </>
      ),
      children: couponTabContent,
    },
    {
      key: "cart",
      label: (
        <>
          <ShoppingCartOutlined /> Giỏ hàng
        </>
      ),
      children: (
        <ProfileListTab
          items={profile?.cart}
          emptyDescription="Giỏ hàng của bạn đang trống."
          getTitle={(entry, index) => {
            const ticket = getReferenceLabel(entry?.ticket_id, [
              "transactionId",
              "ticketCode",
            ]);
            const order = getReferenceLabel(entry?.order_id, [
              "orderCode",
              "code",
            ]);
            return (
              [ticket && `Vé: ${ticket}`, order && `Đơn hàng: ${order}`]
                .filter(Boolean)
                .join(" · ") || `Mục ${index + 1}`
            );
          }}
        />
      ),
    },
  ];

  const points = Number(profile?.loyaltyPoints);
  const hasPoints =
    profile?.loyaltyPoints !== null &&
    profile?.loyaltyPoints !== undefined &&
    Number.isFinite(points);

  return (
    <div className="membership-content">
      <div className="membership-banner">
        <div className="membership-banner-copy">
          <span className="membership-eyebrow">LOTTE CINEMA · MEMBERSHIP</span>
          <Typography.Title level={2}>Đặc quyền dành riêng cho bạn</Typography.Title>
          <Typography.Paragraph>
            Tích điểm sau mỗi lần xem phim và đổi điểm lấy ưu đãi cho lần hẹn
            tiếp theo.
          </Typography.Paragraph>
        </div>
        <div className="membership-points">
          <span className="membership-points-icon">
            <StarFilled />
          </span>
          <span className="membership-points-label">Điểm tích lũy</span>
          <strong>{hasPoints ? points.toLocaleString("vi-VN") : "—"}</strong>
          <span>điểm</span>
        </div>
      </div>

      <MembershipDashboard
        profile={profile}
        pointsToRedeem={pointsToRedeem}
        setPointsToRedeem={setPointsToRedeem}
        onRedeem={onRedeem}
        redeeming={redeeming}
      />

      <section className="membership-activity">
        <div className="membership-section-heading">
          <div>
            <span className="membership-eyebrow">TÀI KHOẢN CỦA BẠN</span>
            <Typography.Title level={3}>Khám phá thành viên</Typography.Title>
          </div>
          <Typography.Text>
            Theo dõi ưu đãi và những lựa chọn yêu thích
          </Typography.Text>
        </div>
        <Tabs className="membership-tabs" defaultActiveKey="coupons" items={items} />
      </section>
    </div>
  );
}

export default function MembershipPage() {
  const userInfo = useSelector((state) => state.userReducer.userInfor);
  const userId = userInfo?.user_inf?.id || userInfo?.user_inf?._id;
  const role = userInfo?.user_inf?.role;
  const canAccessMembership = role === "customer" || role === "admin";
  const profileQuery = useAsync({
    service: () => fetchFavoriteProfileAPI(role),
    queryKey: ["favorite-profile", userId || role],
    enabled: canAccessMembership,
    trackLoading: false,
  });
  const couponQuery = useAsync({
    service: () => fetchCouponListAPI(role),
    queryKey: ["membership-coupon-list", userId || role],
    enabled: canAccessMembership,
    trackLoading: false,
  });
  const [pointsToRedeem, setPointsToRedeem] = useState(null);
  const redeemMutation = useAsyncMutation({
    service: (points) => fetchRedeemPointsAPI(role, points),
    onSuccess: async (result) => {
      const pointsSpent = result?.pointsSpent;
      const remainingPoints = result?.remainingPoints;
      const couponCode = getReferenceLabel(result?.coupon, [
        "code",
        "couponCode",
      ]);
      const details = [
        pointsSpent !== null &&
        pointsSpent !== undefined &&
        Number.isFinite(Number(pointsSpent))
          ? `Đã dùng ${Number(pointsSpent).toLocaleString("vi-VN")} điểm`
          : null,
        remainingPoints !== null &&
        remainingPoints !== undefined &&
        Number.isFinite(Number(remainingPoints))
          ? `Còn lại ${Number(remainingPoints).toLocaleString("vi-VN")} điểm`
          : null,
        couponCode ? `Mã coupon: ${couponCode}` : null,
      ]
        .filter(Boolean)
        .join(". ");

      setPointsToRedeem(null);
      notification.success({
        message: "Đổi điểm thành công",
        description: details || "Coupon mới đã được thêm vào danh sách mã giảm giá.",
      });
      await Promise.all([profileQuery.refetch(), couponQuery.refetch()]);
    },
    onError: (error) => {
      notification.error({
        message: "Không thể đổi điểm",
        description: error?.response?.data?.message || error?.message,
      });
    },
  });

  const { data: response, loading, isError, error, refetch } = profileQuery;
  const resolvedCouponList = couponQuery.data;
  const coupons = Array.isArray(resolvedCouponList)
    ? resolvedCouponList
    : resolvedCouponList?.coupons ?? resolvedCouponList?.data ?? [];

  const resolvedProfile =
    response?.profiles ??
    response?.profile ??
    response?.favoriteUser ??
    response?.favorite_user ??
    response ??
    null;
  const profile = Array.isArray(resolvedProfile)
    ? resolvedProfile[0] || null
    : resolvedProfile;

  return (
    <main className="membership-page">
      <div className="membership-shell">
        <header className="membership-page-heading">
          <span className="membership-eyebrow">LOYALTY PROGRAM</span>
          <Typography.Title level={1}>Thành viên Lotte Cinema</Typography.Title>
          <Typography.Paragraph>
            Mỗi khoảnh khắc tại rạp đều có thể trở thành một ưu đãi dành cho bạn.
          </Typography.Paragraph>
        </header>
        {!canAccessMembership ? (
          <Alert
            className="membership-state"
            type="warning"
            showIcon
            message="Chương trình thành viên chỉ dành cho tài khoản khách hàng và quản trị viên."
          />
        ) : loading ? (
          <div className="membership-state membership-loading">
            <Spin size="large" />
          </div>
        ) : isError ? (
          <Alert
            className="membership-state"
            type="error"
            showIcon
            message="Không thể tải hồ sơ thành viên"
            description={error?.response?.data?.message || error?.message}
            action={<Button onClick={() => refetch()}>Thử lại</Button>}
          />
        ) : (
          <Membership
            profile={profile}
            coupons={Array.isArray(coupons) ? coupons : []}
            couponLoading={couponQuery.loading}
            couponError={couponQuery.isError ? couponQuery.error : null}
            refetchCoupons={couponQuery.refetch}
            onRedeem={() => redeemMutation.mutate(pointsToRedeem)}
            redeeming={redeemMutation.isLoading}
            pointsToRedeem={pointsToRedeem}
            setPointsToRedeem={setPointsToRedeem}
          />
        )}
      </div>
    </main>
  );
}
