import { request } from "../configs/axios";

// ---------- Customer ----------
const fetchValidateCouponAPI = (role, code, subtotal) => {
  return request({
    url: `/${role}/coupon/validate`,
    method: "POST",
    data: { code, subtotal },
  });
};

const fetchCouponListAPI = (role) => {
  return request({
    url: `/${role}/coupon/list`,
    method: "GET",    
  });
};

// ---------- Admin ----------
const fetchAllCouponsAPI = () => {
  return request({
    url: `/admin/coupon/all`,
    method: "GET",
  });
};

const fetchCreateCouponAPI = (data) => {
  return request({
    url: `/admin/coupon/create`,
    method: "POST",
    data,
  });
};

const fetchUpdateCouponAPI = (id, data) => {
  return request({
    url: `/admin/coupon/${id}`,
    method: "PUT",
    data,
  });
};

const fetchReactivateCouponAPI = (id) => {
  return request({
    url: `/admin/coupon/${id}/reactivate`,
    method: "POST",
  });
};

const fetchDeleteCouponAPI = (id) => {
  return request({
    url: `/admin/coupon/${id}`,
    method: "DELETE",
  });
};

export {
  fetchValidateCouponAPI,
  fetchAllCouponsAPI,
  fetchCreateCouponAPI,
  fetchUpdateCouponAPI,
  fetchReactivateCouponAPI,
  fetchDeleteCouponAPI,
  fetchCouponListAPI,
};
