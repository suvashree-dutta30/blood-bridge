export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const BLOOD_COMPONENTS = [
  'Whole Blood',
  'Packed Red Blood Cells (PRBC)',
  'Fresh Frozen Plasma (FFP)',
  'Platelets (RDP/SDP)',
  'Cryoprecipitate',
];

export const PRIORITY_ORDER = ['critical emergency', 'urgent', 'planned operation', 'scheduled requirement'];

export const NETWORK_HOSPITALS = [
  { id: 'hosp-1', name: 'Central Medical Grid, Mumbai', code: 'CMG', city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lon: 72.8777, contact: '+91 22 4000 1000', email: 'blood@cmg-hospital.org', beds: 1200, registration: 'MH-HOSP-1001' },
  { id: 'hosp-2', name: 'City General Hospital, Pune', code: 'CGH', city: 'Pune', state: 'Maharashtra', lat: 18.5204, lon: 73.8567, contact: '+91 20 4000 2000', email: 'blood@citygeneral.org', beds: 650, registration: 'MH-HOSP-2044' },
  { id: 'hosp-3', name: 'Riverside Medical Center, Kolkata', code: 'RMC', city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639, contact: '+91 33 4000 3000', email: 'blood@riversidemed.org', beds: 480, registration: 'WB-HOSP-1180' },
];

export const BLOOD_BANKS = [
  {
    id: 'bank-1',
    name: 'National Blood Bank — Mumbai Region',
    code: 'NBB',
    type: 'government',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Central Medical Grid, Mumbai',
    lat: 19.076,
    lon: 72.8777,
    contact: '+91 22 4000 1800',
    email: 'ops@nationalbloodbank.org',
    userId: 'gov-bank-mumbai',
  },
  {
    id: 'bank-2',
    name: 'Red Cross Blood Bank — Western Region',
    code: 'RCB',
    type: 'private',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Western Region Centre, Pune',
    lat: 18.5204,
    lon: 73.8567,
    contact: '+91 20 4000 2200',
    email: 'dispatch@redcrosswb.org',
    userId: 'private-bank-pune',
  },
  {
    id: 'bank-3',
    name: 'State Blood Bank — Delhi North',
    code: 'SBD',
    type: 'government',
    city: 'Delhi',
    state: 'Delhi',
    address: 'North District Centre, Delhi',
    lat: 28.7041,
    lon: 77.1025,
    contact: '+91 11 4000 3300',
    email: 'ops@statebloodbank.org',
    userId: 'gov-bank-delhi',
  },
  {
    id: 'bank-4',
    name: 'LifeLine Blood Agency — Bengaluru',
    code: 'LLB',
    type: 'private',
    city: 'Bengaluru',
    state: 'Karnataka',
    address: 'LifeLine Centre, Bengaluru',
    lat: 12.9716,
    lon: 77.5946,
    contact: '+91 80 4000 4400',
    email: 'ops@lifelineagency.org',
    userId: 'private-bank-bengaluru',
  },
];

const baseInventory = [
  { id: 'inv-1', batchId: 'B1-O-PRB-001', bloodGroup: 'O+', component: 'Packed Red Blood Cells (PRBC)', units: 42, source: 'bank-1', expiryDate: '2026-12-28T00:00:00', collectionDate: '2026-11-28T00:00:00' },
  { id: 'inv-2', batchId: 'B1-O-WB-002', bloodGroup: 'O-', component: 'Whole Blood', units: 18, source: 'bank-1', expiryDate: '2026-12-21T00:00:00', collectionDate: '2026-11-21T00:00:00' },
  { id: 'inv-3', batchId: 'B2-A-PRB-003', bloodGroup: 'A+', component: 'Packed Red Blood Cells (PRBC)', units: 25, source: 'bank-2', expiryDate: '2027-01-04T00:00:00', collectionDate: '2026-12-04T00:00:00' },
  { id: 'inv-4', batchId: 'B1-B-PLT-004', bloodGroup: 'B+', component: 'Platelets (RDP/SDP)', units: 60, source: 'bank-1', expiryDate: '2026-12-14T00:00:00', collectionDate: '2026-12-02T00:00:00' },
  { id: 'inv-5', batchId: 'B2-AB-FFP-005', bloodGroup: 'AB+', component: 'Fresh Frozen Plasma (FFP)', units: 12, source: 'bank-2', expiryDate: '2026-12-28T00:00:00', collectionDate: '2026-11-30T00:00:00' },
  { id: 'inv-6', batchId: 'B1-A-WB-006', bloodGroup: 'A-', component: 'Whole Blood', units: 9, source: 'bank-1', expiryDate: '2026-12-11T00:00:00', collectionDate: '2026-11-27T00:00:00' },
  { id: 'inv-7', batchId: 'B2-B-PRB-007', bloodGroup: 'B-', component: 'Packed Red Blood Cells (PRBC)', units: 7, source: 'bank-2', expiryDate: '2026-12-15T00:00:00', collectionDate: '2026-11-29T00:00:00' },
  { id: 'inv-8', batchId: 'B1-AB-CRY-008', bloodGroup: 'AB-', component: 'Cryoprecipitate', units: 15, source: 'bank-1', expiryDate: '2027-01-12T00:00:00', collectionDate: '2026-12-01T00:00:00' },
  { id: 'inv-9', batchId: 'B1-O-PLT-009', bloodGroup: 'O+', component: 'Platelets (RDP/SDP)', units: 34, source: 'bank-1', reserved: 0, expiryDate: '2026-12-19T00:00:00', collectionDate: '2026-12-03T00:00:00' },
  { id: 'inv-10', batchId: 'B2-A-FFP-010', bloodGroup: 'A+', component: 'Fresh Frozen Plasma (FFP)', units: 6, source: 'bank-2', expiryDate: '2026-12-30T00:00:00', collectionDate: '2026-12-01T00:00:00' },
  { id: 'inv-11', batchId: 'B3-O-PRB-011', bloodGroup: 'O+', component: 'Packed Red Blood Cells (PRBC)', units: 20, source: 'bank-3', expiryDate: '2027-01-20T00:00:00', collectionDate: '2026-12-05T00:00:00' },
  { id: 'inv-12', batchId: 'B4-B-PRB-012', bloodGroup: 'B+', component: 'Packed Red Blood Cells (PRBC)', units: 16, source: 'bank-4', expiryDate: '2027-01-18T00:00:00', collectionDate: '2026-12-06T00:00:00' },
];

export const INVENTORY = baseInventory.map((item) => {
  const reserved = item.reserved || 0;
  const available = Math.max(0, item.units - reserved);
  return {
    ...item,
    bankId: item.source,
    totalUnits: item.units,
    availableUnits: available,
    reservedUnits: reserved,
    status: item.status || (available > 0 ? 'available' : 'reserved'),
    updatedAt: '2026-12-09T08:00:00',
    history: [
      { id: `hist-${item.id}`, at: item.collectionDate, action: 'created', detail: `Batch ${item.batchId} recorded with ${item.units} units.`, actor: item.source },
    ],
  };
});

export const PATIENTS = [
  { id: 'pat-1', name: 'Aarav Sharma', age: 34, bloodGroup: 'O+', phone: '+91 98200 33445', email: 'aarav.sharma@example.com', location: 'Mumbai', lat: 19.076, lon: 72.8777, hospitalId: 'hosp-1', status: 'active' },
  { id: 'pat-2', name: 'Priya Patil', age: 29, bloodGroup: 'B+', phone: '+91 98100 88990', email: 'priya.patil@example.com', location: 'Pune', lat: 18.5204, lon: 73.8567, hospitalId: 'hosp-2', status: 'active' },
  { id: 'pat-3', name: 'Rohan Das', age: 41, bloodGroup: 'AB+', phone: '+91 94470 22110', email: 'rohan.das@example.com', location: 'Kolkata', lat: 22.5726, lon: 88.3639, hospitalId: 'hosp-3', status: 'active' },
];

export const RESERVATIONS = [
  { id: 'res-1', requestId: 'req-1', inventoryId: 'inv-1', units: 2, status: 'reserved', reservedBy: 'bank-1', reservedAt: '2026-12-02T10:15:00' },
];

export const NOTIFICATIONS = [
  { id: 'ntf-1', audience: 'hospital', ownerId: 'hosp-1', message: 'Blood request req-1 was approved and stock reserved.', createdAt: '2026-12-02T10:15:00', read: true },
  { id: 'ntf-2', audience: 'patient', ownerId: 'pat-1', message: 'Your blood request req-1 is being processed by the network.', createdAt: '2026-12-02T10:16:00', read: false },
];

export const INSTITUTION_APPROVALS = [
  { id: 'apr-1', institutionType: 'bloodbank', institutionId: 'bank-2', institutionName: 'Red Cross Blood Bank — Western Region', status: 'pending', submittedAt: '2026-12-01T08:30:00' },
  { id: 'apr-2', institutionType: 'hospital', institutionId: 'hosp-3', institutionName: 'Riverside Medical Center, Kolkata', status: 'approved', submittedAt: '2026-11-28T08:30:00', reviewedAt: '2026-11-29T09:20:00', note: 'Verified medical governance documents.' },
];

export const DONORS = [
  { id: 'don-1', name: 'Ramesh Kumar', bloodGroup: 'O+', phone: '+91 98200 11223', lastDonated: '2026-08-14', status: 'active' },
  { id: 'don-2', name: 'Sunita Devi', bloodGroup: 'B+', phone: '+91 98100 44556', lastDonated: '2026-09-02', status: 'active' },
  { id: 'don-3', name: 'Arjun Nair', bloodGroup: 'AB+', phone: '+91 94470 77889', lastDonated: '2026-07-21', status: 'active' },
  { id: 'don-4', name: 'Fatima Sheikh', bloodGroup: 'A+', phone: '+91 98170 33221', lastDonated: '2026-10-05', status: 'active' },
  { id: 'don-5', name: 'Vikram Singh', bloodGroup: 'O-', phone: '+91 98770 66543', lastDonated: '2026-06-30', status: 'deferred' },
];

export const BLOOD_REQUESTS = [
  {
    id: 'req-1',
    type: 'hospital',
    hospitalId: 'hosp-1',
    ownerId: 'hosp-1',
    patientName: 'Aarav Sharma',
    name: 'Aarav Sharma',
    patientId: 'pat-1',
    bloodGroup: 'O+',
    component: 'Packed Red Blood Cells (PRBC)',
    unitsNeeded: 2,
    unitsReserved: 2,
    requiredDateTime: '2026-12-10T09:00',
    status: 'fulfilled',
    priority: 'critical emergency',
    urgency: 'critical',
    requestedBy: 'Dr. Mehta',
    email: 'blood@cmg-hospital.org',
    phone: '+91 22 4000 1000',
    location: 'Mumbai',
    lat: 19.076,
    lon: 72.8777,
    bankId: 'bank-1',
    createdAt: '2026-12-02T09:30:00',
    requisition: { name: 'requisition-req-1.pdf', size: 184320, type: 'application/pdf', dataUrl: null },
  },
  {
    id: 'req-2',
    type: 'hospital',
    hospitalId: 'hosp-2',
    ownerId: 'hosp-2',
    patientName: 'Priya Patil',
    name: 'Priya Patil',
    patientId: 'pat-2',
    bloodGroup: 'B+',
    component: 'Platelets (RDP/SDP)',
    unitsNeeded: 1,
    unitsReserved: 1,
    requiredDateTime: '2026-12-11T14:10',
    status: 'in transit',
    priority: 'urgent',
    urgency: 'high',
    requestedBy: 'Dr. Kulkarni',
    email: 'blood@citygeneral.org',
    phone: '+91 20 4000 2000',
    location: 'Pune',
    lat: 18.5204,
    lon: 73.8567,
    bankId: 'bank-2',
    createdAt: '2026-12-06T14:10:00',
    requisition: { name: 'requisition-req-2.jpg', size: 92480, type: 'image/jpeg', dataUrl: null },
  },
  {
    id: 'req-3',
    type: 'patient',
    patientId: 'pat-3',
    ownerId: 'pat-3',
    patientName: 'Rohan Das',
    name: 'Rohan Das',
    bloodGroup: 'AB+',
    component: 'Fresh Frozen Plasma (FFP)',
    unitsNeeded: 1,
    unitsReserved: 0,
    requiredDateTime: '2026-12-12T11:45',
    status: 'pending',
    priority: 'planned operation',
    urgency: 'medium',
    requestedBy: 'Rohan Das',
    email: 'rohan.das@example.com',
    phone: '+91 94470 22110',
    location: 'Kolkata',
    lat: 22.5726,
    lon: 88.3639,
    bankId: null,
    createdAt: '2026-12-08T11:45:00',
    requisition: { name: 'prescription-req-3.png', size: 112640, type: 'image/png', dataUrl: null },
  },
];

export const EXPIRING_STOCK = INVENTORY.filter((item) => item.expiryDate && new Date(item.expiryDate) <= new Date('2027-01-01'));

export const ROLE_ACCOUNTS = [
  { roleKey: 'patient', email: 'patient@bloodbridge.org', password: 'patient123', name: 'Aarav Sharma', ownerId: 'pat-1', roleLabel: 'Patient' },
  { roleKey: 'hospital', email: 'hospital@bloodbridge.org', password: 'hospital123', name: 'Central Medical Grid, Mumbai', ownerId: 'hosp-1', roleLabel: 'Hospital', lat: 19.076, lon: 72.8777 },
  { roleKey: 'bloodbank', email: 'govbank@bloodbridge.org', password: 'govbank123', name: 'National Blood Bank — Mumbai Region', ownerId: 'bank-1', bankId: 'bank-1', bankType: 'government', roleLabel: 'Government Blood Bank' },
  { roleKey: 'bloodbank', email: 'privatebank@bloodbridge.org', password: 'privatebank123', name: 'Red Cross Blood Bank — Western Region', ownerId: 'bank-2', bankId: 'bank-2', bankType: 'private', roleLabel: 'Private Blood Bank' },
  { roleKey: 'admin', email: 'admin@bloodbridge.org', password: 'admin123', name: 'Central Network Admin', ownerId: 'admin', roleLabel: 'Central Network Admin' },
];
