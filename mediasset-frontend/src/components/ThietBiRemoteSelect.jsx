import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Select, Spin } from 'antd';
import apiClient from '../services/apiClient';

const DEFAULT_PAGE_SIZE = 20;

export const defaultFormatThietBiLabel = (t) =>
  `[${t.maDinhDanh}] ${t.tenThietBi}${t.tenKhoaPhong ? ` (${t.tenKhoaPhong})` : ''}`;

/**
 * Ô chọn thiết bị hỗ trợ tìm kiếm phân trang phía máy chủ (Server-side remote search).
 * Chỉ tải 20 bản ghi mỗi trang theo từ khóa thay vì nạp toàn bộ danh sách 100-300 thiết bị.
 */
const ThietBiRemoteSelect = ({
  value,
  onChange,
  onSelectDevice,
  valueField = 'id',
  placeholder = 'Nhập mã định danh hoặc tên thiết bị để tìm...',
  pageSize = DEFAULT_PAGE_SIZE,
  extraParams,
  filterOptionItem,
  disableItem,
  formatLabel = defaultFormatThietBiLabel,
  allowClear = true,
  disabled = false,
  style,
  ...restProps
}) => {
  const [items, setItems] = useState([]);
  const [selectedCache, setSelectedCache] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const debounceRef = useRef(null);
  const requestIdRef = useRef(0);

  const extraParamsKey = JSON.stringify(extraParams || {});

  const fetchPage = useCallback(
    async (searchText, targetPage, append = false) => {
      const currentRequestId = ++requestIdRef.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const parsedExtra = extraParamsKey ? JSON.parse(extraParamsKey) : {};
        const params = {
          page: targetPage,
          pageSize,
          ...parsedExtra,
        };
        if (searchText && searchText.trim()) {
          params.keyword = searchText.trim();
        }

        const res = await apiClient.get('/ThietBi', { params });
        if (currentRequestId !== requestIdRef.current) return;

        const payload = res.data?.data;
        const fetched = Array.isArray(payload?.items) ? payload.items : [];
        const total = typeof payload?.totalCount === 'number' ? payload.totalCount : fetched.length;

        setTotalCount(total);
        setPage(targetPage);
        setItems((prev) => {
          if (!append) return fetched;
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...fetched.filter((x) => !seen.has(x.id))];
        });
      } catch {
        if (!append && currentRequestId === requestIdRef.current) {
          setItems([]);
          setTotalCount(0);
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [extraParamsKey, pageSize]
  );

  // Tải trang đầu tiên (20 bản ghi) khi khởi tạo hoặc bộ lọc thay đổi
  useEffect(() => {
    fetchPage(keyword, 1, false);
  }, [fetchPage]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nếu có sẵn value (chỉnh sửa hoặc mở từ URL) mà chưa nằm trong trang hiện tại, tải chi tiết 1 thiết bị
  useEffect(() => {
    if (!value || valueField !== 'id' || Array.isArray(value)) return;
    const existsInItems = items.some((x) => x.id === value);
    if (existsInItems || selectedCache?.id === value) return;

    let cancelled = false;
    apiClient
      .get(`/ThietBi/${value}`)
      .then((res) => {
        if (cancelled) return;
        const device = res.data?.data;
        if (device?.id) {
          setSelectedCache(device);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [value, items, selectedCache]);

  const handleSearch = (text) => {
    setKeyword(text);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      fetchPage(text, 1, false);
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handlePopupScroll = (e) => {
    const target = e.target;
    if (
      !loading &&
      !loadingMore &&
      items.length < totalCount &&
      target.scrollTop + target.offsetHeight >= target.scrollHeight - 24
    ) {
      fetchPage(keyword, page + 1, true);
    }
  };

  const mergedOptions = useMemo(() => {
    const baseList = typeof filterOptionItem === 'function' ? items.filter(filterOptionItem) : items;
    const list =
      selectedCache && !baseList.some((x) => x.id === selectedCache.id)
        ? [selectedCache, ...baseList]
        : baseList;

    return list.map((t) => ({
      value: t[valueField],
      label: formatLabel(t),
      disabled: typeof disableItem === 'function' ? disableItem(t) : false,
      device: t,
    }));
  }, [items, selectedCache, filterOptionItem, disableItem, formatLabel, valueField]);

  const handleChange = (val, option) => {
    const picked = option?.device || items.find((x) => x[valueField] === val) || null;
    if (picked) {
      setSelectedCache(picked);
    }
    if (typeof onChange === 'function') {
      onChange(val, option);
    }
    if (typeof onSelectDevice === 'function') {
      onSelectDevice(picked);
    }
  };

  return (
    <Select
      showSearch
      allowClear={allowClear}
      disabled={disabled}
      value={value}
      onChange={handleChange}
      onSearch={handleSearch}
      filterOption={false}
      onPopupScroll={handlePopupScroll}
      loading={loading || loadingMore}
      placeholder={placeholder}
      notFoundContent={loading ? <Spin size="small" /> : 'Không tìm thấy thiết bị phù hợp'}
      options={mergedOptions}
      style={style}
      {...restProps}
    />
  );
};

export default ThietBiRemoteSelect;
