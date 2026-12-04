import { useCallback, useEffect, useRef, useState } from "react";
import { getDistance } from "constants/common";

const GEO_CACHE_KEY = 'GEO_LOCATION_CACHE';
const GEO_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 tiếng

const getCachedLocation = () => {
  return null; // Cache tạm thời disabled để test
};

const setCachedLocation = (data) => {
  // Cache tạm thời disabled để test
};

const reverseGeocode = async ({ latitude, longitude }) => {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
  );
  if (!res.ok) {
    throw new Error(`Reverse geocoding failed with HTTP ${res.status}`);
  }
  return res.json();
};

const normalizeCityName = (city) => {
  if (!city) return "";
  if (city.includes("Ho Chi Minh")) return "TP.HCM";
  if (city.includes("Hanoi") || city.includes("Ha Noi")) return "Hà Nội";
  return city;
};

const normalizeRegionKey = (value) => {
  const normalized = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  if (/^(thanhpho)?(hochiminh(city)?|tphcm|hcm|saigon)$/.test(normalized)) {
    return "hochiminh";
  }
  if (/^(thanhpho)?hanoi(city)?$/.test(normalized)) {
    return "hanoi";
  }

  return normalized
    .replace(/^(thanhpho|tp)/, "")
    .replace(/(city|province)$/, "");
};

const stripDistrictPrefix = (s) => String(s || "").replace("Quận", "").trim();

const findRegion = (locations, city) => {
  if (!Array.isArray(locations) || locations.length === 0) return null;
  const cityKey = normalizeRegionKey(normalizeCityName(city));
  if (!cityKey) return null;

  return locations.find((loc) =>
    [loc?.vungMien, loc?.name, loc?.location, loc?.city]
      .some((name) => normalizeRegionKey(name) === cityKey),
  ) || null;
};

const findDistrict = ({ region, addressDistrict, cinemas, coords, city }) => {
  const districts = region?.cumRap;
  if (!Array.isArray(districts) || districts.length === 0) return "";

  if (coords && Array.isArray(cinemas) && cinemas.length > 0) {
    const cityName = normalizeCityName(city);
    const cinemasInCity = cinemas.filter((c) =>
      String(c?.address || "").includes(cityName),
    );
    if (cinemasInCity.length > 0) {
      let closest = null;
      let min = Infinity;
      cinemasInCity.forEach((cinema) => {
        try {
          const raw = cinema?.coordinates;
          if (!raw) return;
          let coordsArr = raw;
          if (typeof raw === "string") {
            coordsArr = JSON.parse(raw);
          }
          if (!Array.isArray(coordsArr) || coordsArr.length < 2) return;
          const [lat2, lon2] = coordsArr;
          const dist = getDistance(coords.latitude, coords.longitude, lat2, lon2);
          if (dist < min) {
            min = dist;
            closest = cinema;
          }
        } catch (e) {
          return;
        }
      });
      if (closest?.address) {
        const match = districts.find((distName) =>
          String(closest.address).includes(distName),
        );
        if (match) return match;
      }
    }
  }

  const d = String(addressDistrict || "");
  if (d) {
    const dNorm = stripDistrictPrefix(d);
    const match = districts.find((x) => {
      const xStr = String(x || "");
      const xNorm = stripDistrictPrefix(xStr);
      return (
        d.includes(xStr) ||
        xStr.includes(d) ||
        (dNorm && (dNorm.includes(xNorm) || xNorm.includes(dNorm)))
      );
    });
    if (match) return match;
  }

  return districts[0] || "";
};

export const useGeoLocationSelect = ({
  locations,
  cinemas,
  cinemasProvider,
  askOnMount = true,
  onSelect,
  title = "Chia sẻ vị trí",
  content = "Bạn có muốn chia sẻ vị trí để tự động chọn khu vực không?",
}) => {
  const askedRef = useRef(false);
  const [decision, setDecision] = useState("pending");
  const [isLocating, setIsLocating] = useState(false);

  const locate = useCallback(async () => {
    if (!navigator.geolocation) {
      setDecision("denied");
      const error = new Error("Trình duyệt không hỗ trợ định vị");
      console.error("[Cinemas near me] Failed during browser geolocation", error);
      throw error;
    }

    // Dùng cache nếu còn hạn
    const cached = getCachedLocation();
    if (cached) {
      onSelect?.(cached);
      setDecision("granted");
      return cached;
    }

    setIsLocating(true);
    let stage = "browser geolocation";
    try {
      const coords = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(new Error(`Geolocation error ${err.code}: ${err.message}`)),
        );
      });
      console.info("[Cinemas near me] Browser location received", coords);

      stage = "reverse geocoding";
      const data = await reverseGeocode({
        latitude: coords.latitude,
        longitude: coords.longitude,
      });

      const addr = data?.address || {};
      const cityRaw = addr.city || addr.state || "";
      const city = normalizeCityName(cityRaw);
      const district =
        addr.district || addr.city_district || addr.suburb || addr.county || "";

      const region = findRegion(locations, city);
      console.info("[Cinemas near me] Reverse geocoding result", {
        city: cityRaw,
        normalizedCity: city,
        district,
        matchedRegion: region?.vungMien || region?.name || null,
        availableRegions: locations.map((loc) => loc?.vungMien || loc?.name || loc?.location || loc?.city),
      });

      if (region) {
        let cinemasList = cinemas;
        if (
          typeof cinemasProvider === "function" &&
          (!Array.isArray(cinemasList) || cinemasList.length === 0)
        ) {
          try {
            cinemasList = await cinemasProvider();
          } catch (e) {
            cinemasList = cinemas;
          }
        }

        const selectedDistrict = findDistrict({
          region,
          addressDistrict: district,
          cinemas: cinemasList,
          coords,
          city,
        });
        onSelect?.({
          region,
          regionName: region.vungMien,
          district: selectedDistrict,
          coords: { latitude: coords.latitude, longitude: coords.longitude },
          raw: { city, district, address: addr },
        });
        setCachedLocation({
          region,
          regionName: region.vungMien,
          district: selectedDistrict,
          coords: { latitude: coords.latitude, longitude: coords.longitude },
          raw: { city, district, address: addr },
        });
        setDecision("granted");
        return { region, district: selectedDistrict, coords };
      }

      console.warn("[Cinemas near me] Could not match location to a cinema region", {
        city: cityRaw,
      });
      setDecision("denied");
      return null;
    } catch (error) {
      setDecision("denied");
      console.error(`[Cinemas near me] Failed during ${stage}`, error);
      throw error;
    } finally {
      setIsLocating(false);
    }
  }, [cinemas, cinemasProvider, locations, onSelect]);

  useEffect(() => {
    if (!askOnMount || askedRef.current) return;
    if (!Array.isArray(locations) || locations.length === 0) return;

    askedRef.current = true;

    // Nếu có cache thì dùng luôn, không hỏi
    const cached = getCachedLocation();
    if (cached) {
      onSelect?.(cached);
      setDecision("granted");
      return;
    }

    // Gọi thẳng geolocation — browser tự hiện popup xin quyền
    locate().catch(() => setDecision("denied"));
  }, [askOnMount, locate, locations]);

  return { decision, isLocating, locate };
};
