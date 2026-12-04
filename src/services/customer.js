import { request } from "../configs/axios";

const fetchShowtimesCusAPI = (role, id) => {
  return request({
    url: `/${role}/showtime/showtimeDetail/${id}`,
    method: "GET",
  });
};

const fetchFavoriteProfileAPI = (role) => {
  return request({
    url: `/${role}/favorite/profile`,
    method: "GET",
  });
};

const fetchRedeemPointsAPI = (role, points) => {
  return request({
    url: `/${role}/favorite/redeem`,
    method: "POST",
    data: { points },
  });
};

const searchCustomerAPI = (role, keyword) => {
  return request({
    url: `/${role}/user/search`,
    method: "GET",
    params: { keyword },
  });
};

export {
  fetchShowtimesCusAPI,
  fetchFavoriteProfileAPI,
  fetchRedeemPointsAPI,
  searchCustomerAPI,
};
