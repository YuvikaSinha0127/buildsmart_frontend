import client from "../api/client";
const auditService = {
  getLogs: async (page = 0, size = 15) => {
    const res = await client.get(
      `/admin/audit-logs?page=${page}&size=${size}&sortBy=timestamp&sortDir=desc`
    );
    const data = res.data?.data || res.data;
    if (data && typeof data === "object" && "content" in data) {
      return data;
    }
    if (Array.isArray(data)) {
      return {
        content: data,
        totalElements: data.length,
        totalPages: 1,
        page: 0,
        size: data.length
      };
    }
    return { content: [], totalElements: 0, totalPages: 0, page: 0, size: 0 };
  }
};
export {
  auditService
};
