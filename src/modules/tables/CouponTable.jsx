import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, App, Popconfirm, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAsync, useAsyncMutation } from '../../hooks/useAsync';
import { formatDate3 } from '../../utils/common';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import {
  fetchAllCouponsAPI,
  fetchDeleteCouponAPI,
} from 'services/coupon';
import './index.scss';

function CouponTable() {
  const navigate = useNavigate();
  const { notification } = App.useApp();

  const { data: responseContent, loading: isLoading } = useAsync({
    queryKey: ['coupons-list', 'all'],
    service: () => fetchAllCouponsAPI(),
  });

  const [couponList, setCouponList] = useState([]);

  useEffect(() => {
    if (responseContent) {
      const list = Array.isArray(responseContent)
        ? responseContent
        : responseContent?.coupons ?? responseContent?.data ?? [];
      setCouponList(list);
    }
  }, [responseContent]);

  const { mutateAsync: deleteCoupon, isPending: isDeleting } = useAsyncMutation({
    service: (id) => fetchDeleteCouponAPI(id),
    invalidateQueries: [['coupons-list']],
    onSuccess: () => notification.success({ message: 'Thành công', description: 'Đã xóa mã giảm giá!' }),
    onError: () => notification.error({ message: 'Lỗi', description: 'Không thể xóa mã giảm giá.' }),
  });

  const columns = [
    {
      title: 'Mã',
      dataIndex: 'code',
      key: 'code',
      width: 140,
      render: (text) => <Tag color="volcano">{text}</Tag>,
    },
    {
      title: 'Loại',
      dataIndex: 'discountType',
      key: 'discountType',
      width: 130,
      render: (value) => (
        <Tag color={value === 'percentage' ? 'blue' : 'purple'}>
          {value === 'percentage' ? 'Phần trăm' : 'Cố định'}
        </Tag>
      ),
    },
    {
      title: 'Giảm giá',
      dataIndex: 'discountValue',
      key: 'discountValue',
      width: 130,
      render: (value, record) => (
        record.discountType === 'percentage'
          ? `${value}%`
          : `${Number(value || 0).toLocaleString('vi-VN')}đ`
      ),
    },
    {
      title: 'Giảm tối đa',
      dataIndex: 'maxDiscount',
      key: 'maxDiscount',
      width: 140,
      render: (value) => `${Number(value || 0).toLocaleString('vi-VN')}đ`,
    },
    {
      title: 'Đơn tối thiểu',
      dataIndex: 'minSubtotal',
      key: 'minSubtotal',
      width: 140,
      render: (value) => `${Number(value || 0).toLocaleString('vi-VN')}đ`,
    },
    {
      title: 'Lượt dùng',
      key: 'usage',
      width: 110,
      render: (_, record) => `${record.usedCount || 0} / ${record.totalQuantity}`,
    },
    {
      title: 'Thời gian',
      key: 'duration',
      width: 220,
      render: (_, record) => (
        <span>
          {record.startDate ? formatDate3(record.startDate) : '---'} đến {record.endDate ? formatDate3(record.endDate) : '---'}
        </span>
      ),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined style={{ color: '#1677ff' }} />}
            onClick={() => navigate(`/admin/coupon-management/update/${record._id}`)}
          />
          <Popconfirm title="Bạn có chắc muốn xóa mã này?" onConfirm={() => deleteCoupon(record._id)}>
            <Button type="text" danger icon={<DeleteOutlined />} disabled={isDeleting} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="movie-management-container">
      <div className="table-header-actions" style={{ justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button
          className="add-btn"
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate('/admin/coupon-management/create')}
        >
          THÊM MÃ GIẢM GIÁ
        </Button>
      </div>

      <Table
        className="custom-table"
        tableLayout="fixed"
        rowKey="_id"
        columns={columns}
        dataSource={Array.isArray(couponList) ? couponList : []}
        loading={isLoading || isDeleting}
        bordered
        scroll={{ x: 1010 }}
        pagination={false}
      />
    </div>
  );
}

export default CouponTable;