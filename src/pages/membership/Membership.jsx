import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  InputNumber,
  List,
  notification,
  Row,
  Space,
  Spin,
  Statistic,
  Tabs,
  Tag,
  Typography,
} from "antd";
import { useSelector } from "react-redux";
import { useAsync, useAsyncMutation } from "hooks/useAsync";
import { fetchFavoriteProfileAPI, fetchRedeemPointsAPI } from "services/customer";
import { fetchCouponListAPI } from "services/coupon";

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

function MembershipLevelTab({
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

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card>
            <Statistic
              title="Cấp độ thành viên hiện tại"
              value={membershipLevel || "—"}
            />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card>
            <Statistic
              title="Điểm tích lũy"
              value={hasPoints ? points.toLocaleString("vi-VN") : "—"}
              suffix="điểm"
            />
          </Card>
        </Col>
      </Row>

      <Card title="Các cấp độ thành viên">
        <Space size={[8, 12]} wrap>
          {MEMBERSHIP_LEVELS.map((level) => (
            <Tag
              color={level === membershipLevel ? "gold" : "default"}
              key={level}
            >
              {level}
            </Tag>
          ))}
        </Space>
      </Card>

      <Card title="Đổi điểm lấy coupon">
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Typography.Text>
            1 điểm = 1.000 VND coupon. Coupon dùng một lần và có hạn 30 ngày.
          </Typography.Text>
          <Space wrap>
            <InputNumber
              min={1}
              max={hasPoints ? points : undefined}
              precision={0}
              placeholder="Số điểm muốn đổi"
              value={pointsToRedeem}
              onChange={setPointsToRedeem}
              disabled={!hasPoints || points < 1 || redeeming}
            />
            <Button
              type="primary"
              loading={redeeming}
              disabled={
                !Number.isInteger(pointsToRedeem) ||
                pointsToRedeem < 1 ||
                pointsToRedeem > points
              }
              onClick={onRedeem}
            >
              Đổi điểm
            </Button>
          </Space>
        </Space>
      </Card>
    </Space>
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
      key: "level",
      label: "Cấp độ thành viên",
      children: (
        <MembershipLevelTab
          profile={profile}
          pointsToRedeem={pointsToRedeem}
          setPointsToRedeem={setPointsToRedeem}
          onRedeem={onRedeem}
          redeeming={redeeming}
        />
      ),
    },
    {
      key: "events",
      label: "Sự kiện riêng tư",
      children: <Empty description="Chưa có sự kiện riêng tư dành cho thành viên." />,
    },
    {
      key: "cinemas",
      label: "Rạp yêu thích",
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
      label: "Phim yêu thích",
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
      label: "Mã giảm giá",
      children: couponTabContent,
    },
    {
      key: "cart",
      label: "Giỏ hàng",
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

  return <Tabs defaultActiveKey="level" items={items} />;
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
    response?.profile ??
    response?.favoriteUser ??
    response?.favorite_user ??
    response ??
    null;
  const profile = Array.isArray(resolvedProfile)
    ? resolvedProfile[0] || null
    : resolvedProfile;

  return (
    <main className="container py-5">
      <Card title="Chương trình thành viên">
        {!canAccessMembership ? (
          <Alert
            type="warning"
            showIcon
            message="Chương trình thành viên chỉ dành cho tài khoản khách hàng và quản trị viên."
          />
        ) : loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
            <Spin size="large" />
          </div>
        ) : isError ? (
          <Alert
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
      </Card>
    </main>
  );
}
