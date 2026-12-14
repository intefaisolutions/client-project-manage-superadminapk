export type RootStackParamList = {
  Login: undefined;
  Otp: { phoneNumber: string };
  Dashboard: undefined;
  // Agency Management screens (preserved)
  AgencyDetail: { id: string };
  AgencyForm: { id?: string }; // id present = edit mode; absent = create mode
  AgencyList: undefined;
  // Additional Super Admin Console modules
  ActivityLogs: undefined;
  Roles: undefined;
  RoleForm: { roleId?: string };
  DepartmentsMaster: undefined;
  ServicesCatalog: undefined;
  ServiceForm: { serviceId?: string; duplicateFrom?: any };
  SystemSettings: undefined;
};
