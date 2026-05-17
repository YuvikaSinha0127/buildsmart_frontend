import { useState, useEffect } from "react";
import { Modal, Form, Alert } from "react-bootstrap";
import { 
  FaUserShield, FaUserTie, FaHardHat, FaShieldAlt, 
  FaWallet, FaTruck, FaCheck, FaCircle, FaPauseCircle, FaBan 
} from "react-icons/fa";
import { AppButton } from "../common/AppButton";
import { userService } from "../../services/userService";

const ROLE_CONFIG = [
  { value: "ADMIN",           label: "Admin",           icon: FaUserShield, bg: "#FCEBEB", color: "#A32D2D", desc: "Full system access" },
  { value: "PROJECT_MANAGER", label: "Project Manager", icon: FaUserTie,    bg: "#FFE8DC", color: "#993C1D", desc: "Manage projects & teams" },
  { value: "SITE_ENGINEER",   label: "Site Engineer",   icon: FaHardHat,    bg: "#E1F2FB", color: "#0F5A87", desc: "On-site operations" },
  { value: "SAFETY_OFFICER",  label: "Safety Officer",  icon: FaShieldAlt,  bg: "#FFF4DB", color: "#854F0B", desc: "Inspections & incidents" },
  { value: "FINANCE_OFFICER", label: "Finance Officer", icon: FaWallet,     bg: "#E6F2EA", color: "#1F5A36", desc: "Budgets & payments" },
  { value: "VENDOR",          label: "Vendor",          icon: FaTruck,      bg: "#EEF0F3", color: "#4A5260", desc: "External supplier" }
];

const STATUS_CONFIG = [
  { value: "ACTIVE",    label: "Active",    icon: FaCircle,      bg: "#E6F2EA", color: "#1F5A36", desc: "Can access" },
  { value: "INACTIVE",  label: "Inactive",  icon: FaPauseCircle, bg: "#FFF4DB", color: "#854F0B", desc: "Temporarily off" },
  { value: "SUSPENDED", label: "Suspended", icon: FaBan,         bg: "#FCEBEB", color: "#A32D2D", desc: "Access revoked" }
];

const CustomDropdown = ({ value, options, onChange, label }) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((opt) => opt.value === value) || options[0];
  const SelectedIcon = selected.icon;

  useEffect(() => {
    const handleClick = (e) => { if (!e.target.closest(`[data-dropdown="${label}"]`)) setOpen(false); };
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, label]);

  return (
    <div data-dropdown={label} className="position-relative">
      <div 
        onClick={() => setOpen(!open)} 
        className="d-flex align-items-center justify-content-between rounded-3 px-3 py-2 border bg-light" 
        style={{ cursor: "pointer", minHeight: "50px" }}
      >
        <div className="d-flex align-items-center gap-2">
          <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: 32, height: 32, backgroundColor: selected.bg, color: selected.color }}>
            <SelectedIcon size={14} />
          </div>
          <div>
            <div className="fw-bold small">{selected.label}</div>
            <div className="text-muted" style={{ fontSize: "0.65rem" }}>{selected.desc}</div>
          </div>
        </div>
        <span className="small text-muted">{open ? "▲" : "▼"}</span>
      </div>
      {open && (
        <div className="position-absolute w-100 mt-1 rounded-3 shadow border bg-white" style={{ zIndex: 1000, maxHeight: "250px", overflowY: "auto" }}>
          {options.map((opt) => (
            <div 
              key={opt.value} 
              onClick={() => { onChange(opt.value); setOpen(false); }} 
              className="d-flex align-items-center gap-2 px-3 py-2 border-bottom" 
              style={{ cursor: "pointer", backgroundColor: value === opt.value ? "#f8f9fa" : "white" }}
            >
              <div className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0" style={{ width: 28, height: 28, backgroundColor: opt.bg, color: opt.color }}>
                <opt.icon size={12} />
              </div>
              <div className="flex-grow-1">
                <div className="fw-bold small">{opt.label}</div>
                <div className="text-muted" style={{ fontSize: "0.6rem" }}>{opt.desc}</div>
              </div>
              {value === opt.value && <FaCheck size={10} className="text-primary" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const UserFormModal = ({ show, onHide, editUser, onSuccess }) => {
  const isEdit = !!editUser;
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", role: "SITE_ENGINEER", status: "ACTIVE", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (editUser) setFormData({ ...editUser, password: "" });
    else setFormData({ name: "", email: "", phone: "", role: "SITE_ENGINEER", status: "ACTIVE", password: "" });
    setError(null);
  }, [editUser, show]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (isEdit) await userService.updateUser(editUser.userId, formData);
      else await userService.createUser(formData);
      onSuccess(); onHide();
    } catch (err) { 
      setError(err?.response?.data?.message || "Operation failed."); 
    } finally { 
      setIsLoading(false); 
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fw-bold">{isEdit ? "Edit User" : "Add New User"}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="px-4 py-3">
          {error && <Alert variant="danger" className="rounded-3">{error}</Alert>}
          
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted text-uppercase">Full Name</Form.Label>
            <Form.Control 
              required type="text" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})} 
              className="rounded-3 py-2 bg-light border-0" 
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted text-uppercase">Email Address</Form.Label>
            <Form.Control 
              required type="email" 
              value={formData.email} 
              disabled={isEdit} 
              onChange={(e) => setFormData({...formData, email: e.target.value})} 
              className="rounded-3 py-2 bg-light border-0" 
            />
            {isEdit && <Form.Text className="text-muted">Email cannot be changed.</Form.Text>}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted text-uppercase">Phone (Optional)</Form.Label>
            <Form.Control 
              type="tel" 
              value={formData.phone} 
              onChange={(e) => setFormData({...formData, phone: e.target.value})} 
              className="rounded-3 py-2 bg-light border-0" 
              placeholder="9876556789"
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold small text-muted text-uppercase">Role</Form.Label>
            <CustomDropdown 
              value={formData.role} 
              options={ROLE_CONFIG} 
              onChange={(val) => setFormData({...formData, role: val})} 
              label="role" 
            />
          </Form.Group>

          {isEdit && (
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small text-muted text-uppercase">Account Status</Form.Label>
              <CustomDropdown 
                value={formData.status} 
                options={STATUS_CONFIG} 
                onChange={(val) => setFormData({...formData, status: val})} 
                label="status" 
              />
            </Form.Group>
          )}

          {!isEdit && (
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small text-muted text-uppercase">Temporary Password</Form.Label>
              <Form.Control 
                required type="password" 
                minLength={8} 
                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                className="rounded-3 py-2 bg-light border-0" 
              />
            </Form.Group>
          )}
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 px-4 pb-4">
          <AppButton variant="light" onClick={onHide} className="px-4">Cancel</AppButton>
          <AppButton 
            type="submit" 
            disabled={isLoading} 
            className="px-4 fw-bold"
            style={{ backgroundColor: "#FF6B35", border: "none" }}
          >
            {isLoading ? "Saving..." : isEdit ? "Save Changes" : "Create User"}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export { UserFormModal };