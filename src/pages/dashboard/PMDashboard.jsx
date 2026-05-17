import { useEffect, useState } from "react";
import { SITE_LOG_SUBMITTED_EVENT } from "../../utils/siteLogSync";
import { Row, Col, Spinner, Card, ListGroup, Badge } from "react-bootstrap";
import { FaBell, FaTasks, FaCheckCircle, FaFileInvoice, FaShieldAlt, FaExclamationCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { StatWidget } from "../../components/dashboard/StatWidget";
import { BudgetWidget } from "../../components/dashboard/BudgetWidget";
import { RecentApprovalsList } from "../../components/dashboard/RecentApprovalsList";
import { AppButton } from "../../components/common/AppButton";
import analyticsService from "../../services/analyticsService";
import projectService from "../../services/projectService";
import { notificationService } from "../../services/notificationService";
import { useAuth } from "../../context/AuthContext";

const timeAgo = (dateStr) => {
  if (!dateStr) return "Just now";
  const diff = Date.now() - new Date(dateStr).getTime();
  if (isNaN(diff) || diff < 0) return "Just now";
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
};

const getNotifIcon = (type, priority) => {
  if (priority === "CRITICAL") return <FaExclamationCircle className="text-danger" />;
  const safeType = type || "";
  if (safeType.startsWith("TASK")) return <FaTasks className="text-primary" />;
  if (safeType.startsWith("APPROVAL")) return <FaCheckCircle className="text-warning" />;
  if (safeType.startsWith("INVOICE")) return <FaFileInvoice className="text-success" />;
  if (safeType.startsWith("SAFETY")) return <FaShieldAlt className="text-danger" />;
  return <FaBell className="text-muted" />;
};

const PMDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      try {
        const [sum, apprs, notifs] = await Promise.all([
          analyticsService.getDashboardSummary().catch(() => null),
          projectService.getPendingApprovals().catch(() => []),
          notificationService.getNotifications(user, 0, 50).catch(() => [])
        ]);
        if (cancelled) return;
        setSummary(sum);
        setApprovals(apprs);
        setNotifications(notifs);
      } catch (err) {
        console.error("Failed to load PM Dashboard data:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadData();
    const onSiteLogSubmitted = () => {
      loadData();
    };
    window.addEventListener(SITE_LOG_SUBMITTED_EVENT, onSiteLogSubmitted);
    return () => {
      cancelled = true;
      window.removeEventListener(SITE_LOG_SUBMITTED_EVENT, onSiteLogSubmitted);
    };
  }, []);
  if (loading) {
    return <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "400px" }}>
        <Spinner animation="border" variant="primary" />
      </div>;
  }
  const formatCurrency = (val) => {
    if (!val) return "$0.0M";
    if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
    if (val >= 1e3) return `$${(val / 1e3).toFixed(1)}k`;
    return `$${val}`;
  };
  const budgetSpent = summary?.spentBudget || 0;
  const budgetTotal = summary?.totalBudget || 0;
  const budgetPercent = budgetTotal > 0 ? Math.round(budgetSpent / budgetTotal * 100) : 0;
  return <div>
      <Row className="g-4 mb-4">
        <Col xs={12} md={4}>
          <StatWidget
    title="Active Projects"
    value={summary?.activeProjects?.toString() || "0"}
    icon="FaBuilding"
    subtitle={<><span className="text-success fw-bold">+0</span> from last month</>}
    borderLeftColor="var(--bs-primary)"
  />
        </Col>
        <Col xs={6} md={4}>
          <StatWidget
    title="Pending"
    value={summary?.pendingItems?.toString() || approvals.length.toString()}
    icon="FaClipboardList"
    subtitle={<span className="fst-italic">Awaiting signature</span>}
    borderLeftColor="var(--bs-warning)"
  />
        </Col>
        <Col xs={6} md={4}>
          <StatWidget
    title="Safety"
    value={`${summary?.safetyComplianceRate || 0}%`}
    icon="FaHardHat"
    iconColor={(summary?.safetyComplianceRate || 0) > 90 ? "text-success" : "text-warning"}
    subtitle={<><span className={(summary?.safetyComplianceRate || 0) > 90 ? "text-success" : "text-warning"}>●</span> {(summary?.safetyComplianceRate || 0) > 90 ? "All systems clear" : "Check reports"}</>}
    borderLeftColor="var(--bs-success)"
  />
        </Col>
      </Row>

      <Row className="mb-4">
        <Col>
          <BudgetWidget
    title="Budget Performance"
    allocated={formatCurrency(budgetTotal)}
    spent={formatCurrency(budgetSpent)}
    percentage={budgetPercent}
    statusText={budgetPercent > 90 ? "Near Limit" : "On Track"}
    remainingText={`${100 - budgetPercent}% remaining`}
  />
        </Col>
      </Row>

      <Row className="g-4">
        <Col xs={12} lg={6}>
          <RecentApprovalsList
    items={approvals.map((a) => ({
      id: a.approvalId,
      title: a.taskDescription,
      subtitle: `Requested by ${a.requestedBy}`,
      time: new Date(a.requestedAt).toLocaleDateString(),
      icon: "FaFileInvoice"
    }))}
    onViewAll={() => window.location.href = "/approvals"}
  />
        </Col>
        <Col xs={12} lg={6}>
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden h-100">
            <Card.Header className="bg-white border-bottom p-4 d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center gap-2">
                <h5 className="fw-bold text-dark mb-0">Recent Notifications</h5>
                {notifications.filter((n) => !n.read).length > 0 && (
                  <Badge bg="primary" pill>
                    {notifications.filter((n) => !n.read).length}
                  </Badge>
                )}
              </div>
              <AppButton
                className="btn btn-link text-primary p-0 text-decoration-none small text-uppercase fw-bold"
                onClick={() => navigate("/notifications")}
              >
                View All
              </AppButton>
            </Card.Header>
            <ListGroup variant="flush">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-muted small">No notifications</div>
              ) : (
                notifications.slice(0, 5).map((n, index) => (
                  <ListGroup.Item
                    key={n.id}
                    action
                    onClick={() => navigate("/notifications")}
                    className={`p-4 d-flex align-items-start gap-3 border-0 ${index % 2 === 0 ? "bg-light bg-opacity-50" : "bg-white"} ${!n.read ? "fw-semibold" : ""}`}
                  >
                    <div className="bg-secondary bg-opacity-10 p-2 rounded d-flex align-items-center justify-content-center" style={{ width: "40px", height: "40px" }}>
                      {getNotifIcon(n.eventType, n.priority)}
                    </div>
                    <div className="flex-grow-1 overflow-hidden">
                      <div className={`small mb-1 ${!n.read ? "text-dark" : "text-muted"}`}>
                        {n.message}
                      </div>
                      <div className="d-flex justify-content-between small text-muted">
                        <span>{(n.fromRole || "SYSTEM").replace("_", " ")}</span>
                        <span>{timeAgo(n.createdAt)}</span>
                      </div>
                    </div>
                  </ListGroup.Item>
                ))
              )}
            </ListGroup>
          </Card>
        </Col>
      </Row>
    </div>;
};
export {
  PMDashboard
};
