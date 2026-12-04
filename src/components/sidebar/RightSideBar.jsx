import React, { useState, useEffect } from "react";
import { Badge } from "antd";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  FileTextOutlined,
  ShopOutlined,
  EnvironmentOutlined,
  TrophyOutlined,
  CustomerServiceOutlined,
  ArrowUpOutlined,
} from "@ant-design/icons";
import { useAuth } from "contexts/auth.context";
import "./index.scss";

export default function RightSidebar({ cartCount = 0 }) {
  const [isScrolling, setIsScrolling] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const userInfor = useSelector((state) => state.userReducer.userInfor);
  const { openLogin } = useAuth();

  const handleSidebarItemClick = (event) => {
    if (!userInfor) {
      event.preventDefault();
      openLogin();
    }
  };

  // Lắng nghe sự kiện scroll và dùng debounce để xác định khi nào kết thúc scroll
  useEffect(() => {
    let scrollTimeout;

    const handleScroll = () => {
      setIsAtTop(window.scrollY <= 0);
      setIsScrolling(true);

      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setIsScrolling(false);
      }, 300);
    };

    setIsAtTop(window.scrollY <= 0);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, []);

  // Hàm cuộn lên đầu trang
  const scrollToTop = (e) => {
    e.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <div
      className={`right-floating-sidebar ${isScrolling ? "is-scrolling" : "at-rest"}`}
      id="quick"
    >
      <ul>
        {/* Đặt vé nhanh */}
        <li>
          <Link to="/movie-search" onClick={handleSidebarItemClick} title="Đặt vé nhanh">
            <FileTextOutlined className="sidebar-icon" />
            <span>Đặt vé nhanh</span>
          </Link>
        </li>

        {/* Canteen */}
        <li className="canteen-cart-wrap" id="topCanteenCartLi">
          <Link to="/cart" onClick={handleSidebarItemClick} title="Canteen">
            <Badge count={cartCount} offset={[6, 0]}>
              <ShopOutlined className="sidebar-icon" />
            </Badge>
            <span className="quick-cart-label">Canteen</span>
          </Link>
        </li>

        {/* Nơi đặt vé */}
        <li>
          <Link to="/movie-theater" onClick={handleSidebarItemClick} title="Nơi đặt vé">
            <EnvironmentOutlined className="sidebar-icon" />
            <span>Nơi đặt vé</span>
          </Link>
        </li>

        {/* Membership */}
        <li>
          <Link to="/membership" onClick={handleSidebarItemClick} title="Membership">
            <TrophyOutlined className="sidebar-icon" />
            <span>Membership</span>
          </Link>
        </li>

        {/* Trung tâm khách hàng */}
        <li>
          <Link to="/contact" onClick={handleSidebarItemClick} title="Trung tâm khách hàng">
            <CustomerServiceOutlined className="sidebar-icon" />
            <span>Trung tâm KH</span>
          </Link>
        </li>
      </ul>

      {!isAtTop && (
        <a href="#" className="btn_top" title="TOP" onClick={scrollToTop}>
          <span className="top-text">TOP</span>
          <ArrowUpOutlined className="top-icon" />
        </a>
      )}
    </div>
  );
}