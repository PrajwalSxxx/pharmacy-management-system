DROP DATABASE IF EXISTS pharmacy_db;
CREATE DATABASE pharmacy_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pharmacy_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(120),
  address TEXT,
  medicines_supplied TEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT,
  supplier_id INT,
  name VARCHAR(120) NOT NULL,
  batch_number VARCHAR(60) NOT NULL,
  manufacturer VARCHAR(120) NOT NULL,
  purchase_price DECIMAL(10,2) NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  unit ENUM('tablet', 'syrup', 'injection', 'capsule', 'ointment', 'drops') NOT NULL,
  expiry_date DATE NOT NULL,
  reorder_level INT NOT NULL DEFAULT 10,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medicines_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  CONSTRAINT fk_medicines_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  INDEX idx_medicines_name (name),
  INDEX idx_medicines_expiry (expiry_date)
) ENGINE=InnoDB;

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(120),
  address TEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_name (name),
  INDEX idx_customers_phone (phone)
) ENGINE=InnoDB;

CREATE TABLE purchase_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  order_date DATE NOT NULL,
  status ENUM('pending', 'received', 'cancelled') NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  received_date DATE NULL,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_po_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE purchase_order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_order_id INT NOT NULL,
  medicine_id INT NOT NULL,
  quantity INT NOT NULL,
  purchase_price DECIMAL(10,2) NOT NULL,
  line_total DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_poi_order FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_poi_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(40) NOT NULL UNIQUE,
  customer_id INT NULL,
  customer_name VARCHAR(120) NOT NULL DEFAULT 'Walk-in Customer',
  subtotal DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  gst_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(10,2) NOT NULL,
  payment_method ENUM('cash', 'card', 'upi') NOT NULL DEFAULT 'cash',
  sale_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_sales_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_sales_date (sale_date)
) ENGINE=InnoDB;

CREATE TABLE sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  medicine_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  line_total DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  CONSTRAINT fk_sale_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE prescriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  doctor_name VARCHAR(120) NOT NULL,
  medicines_prescribed TEXT NOT NULL,
  prescription_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prescriptions_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO users (full_name, username, password_hash, role, is_active) VALUES
('System Administrator', 'admin', '$2b$10$EfnVujwdr6NwcF4IQsFFTOkpZO/8AR2a544uQMX6fHMJvUg3cyh2K', 'admin', 1),
('Riya Pharmacist', 'staff', '$2b$10$15SjxNf8omOcoET2.KwR7.TS6cWo9OKjNuI97zA.SILLdHoEjLEQO', 'staff', 1),
('Amit Counter Staff', 'amit', '$2b$10$ldp2tMal4uGV2xsT./J0vukxAVs5tQ0wsli7X5NE0DovXzxS6hSwy', 'staff', 1),
('Inactive Demo User', 'inactive', '$2b$10$ldp2tMal4uGV2xsT./J0vukxAVs5tQ0wsli7X5NE0DovXzxS6hSwy', 'staff', 0);

INSERT INTO categories (name, description) VALUES
('Analgesics', 'Pain relief and fever medicines'),
('Antibiotics', 'Medicines used for bacterial infections'),
('Antihistamines', 'Allergy relief medicines'),
('Antacids', 'Acidity and gastric relief medicines'),
('Diabetes Care', 'Medicines for diabetes management'),
('Cardiac Care', 'Heart and blood pressure medicines'),
('Vitamins', 'Supplements and nutrition products'),
('Cough and Cold', 'Respiratory relief medicines'),
('Dermatology', 'Skin care medicines'),
('Eye and Ear Care', 'Drops and eye/ear medicines');

INSERT INTO suppliers (name, contact_person, phone, email, address, medicines_supplied) VALUES
('MediLife Distributors', 'Sanjay Rao', '9876501101', 'sales@medilife.example', '12 Market Road, Pune', 'Pain relief, cough syrups'),
('HealthPlus Agencies', 'Neha Mehta', '9876501102', 'orders@healthplus.example', '45 Station Street, Mumbai', 'Antibiotics, diabetes care'),
('Wellness Pharma Supply', 'Kiran Desai', '9876501103', 'support@wellnesspharma.example', '78 MG Road, Nashik', 'Vitamins, supplements'),
('PrimeCare Wholesalers', 'Farhan Khan', '9876501104', 'primecare@example.com', '21 Civil Lines, Nagpur', 'Cardiac medicines'),
('LifeLine Medical Traders', 'Pooja Patil', '9876501105', 'lifeline@example.com', '9 College Road, Pune', 'Injections, antibiotics'),
('CureFast Pharma', 'Gaurav Iyer', '9876501106', 'curefast@example.com', '34 Lake View, Thane', 'Cold and allergy medicines'),
('Nova Meds Depot', 'Anjali Shah', '9876501107', 'nova@example.com', '18 Ring Road, Surat', 'Antacids, dermatology'),
('TrustMed Supplies', 'Mahesh Nair', '9876501108', 'trustmed@example.com', '56 Brigade Road, Bengaluru', 'General medicines'),
('Apollo Generic Supply', 'Ramesh Bhat', '9876501109', 'apollo.generic@example.com', '11 Anna Salai, Chennai', 'Generic tablets'),
('CareBridge Pharma', 'Leena Thomas', '9876501110', 'carebridge@example.com', '66 Beach Road, Kochi', 'Syrups and drops'),
('HealWell Corporation', 'Vivek Sharma', '9876501111', 'healwell@example.com', '88 Janpath, Delhi', 'Eye and ear care'),
('Medico Central', 'Ishita Sen', '9876501112', 'central@medico.example', '4 Park Street, Kolkata', 'Diabetes and cardiac care'),
('Zenith Pharma Links', 'Rahul Joshi', '9876501113', 'zenith@example.com', '29 Residency Road, Indore', 'OTC medicines'),
('SafeDose Healthcare', 'Maya Kulkarni', '9876501114', 'safedose@example.com', '72 Jubilee Hills, Hyderabad', 'Prescription medicines'),
('Evergreen Medicals', 'Deepak Verma', '9876501115', 'evergreen@example.com', '14 Palace Road, Jaipur', 'Skin and vitamin products');

INSERT INTO medicines (category_id, supplier_id, name, batch_number, manufacturer, purchase_price, selling_price, quantity, unit, expiry_date, reorder_level) VALUES
(1, 1, 'Paracetamol 500mg', 'PCM-B001', 'Cipla Ltd', 0.80, 1.50, 450, 'tablet', DATE_ADD(CURDATE(), INTERVAL 18 MONTH), 80),
(1, 8, 'Ibuprofen 400mg', 'IBU-B014', 'Sun Pharma', 1.60, 3.20, 160, 'tablet', DATE_ADD(CURDATE(), INTERVAL 13 MONTH), 50),
(2, 2, 'Amoxicillin 500mg', 'AMX-C221', 'Alkem Labs', 5.80, 9.50, 70, 'capsule', DATE_ADD(CURDATE(), INTERVAL 25 DAY), 40),
(2, 5, 'Azithromycin 250mg', 'AZI-T110', 'Zydus Healthcare', 8.20, 14.00, 34, 'tablet', DATE_ADD(CURDATE(), INTERVAL 9 MONTH), 45),
(3, 6, 'Cetirizine 10mg', 'CET-A501', 'Dr Reddys', 0.65, 1.20, 25, 'tablet', DATE_ADD(CURDATE(), INTERVAL 16 MONTH), 40),
(3, 6, 'Loratadine 10mg', 'LOR-A224', 'Torrent Pharma', 1.10, 2.40, 120, 'tablet', DATE_ADD(CURDATE(), INTERVAL 11 MONTH), 35),
(4, 7, 'Pantoprazole 40mg', 'PAN-P412', 'Mankind Pharma', 2.20, 4.50, 260, 'tablet', DATE_ADD(CURDATE(), INTERVAL 17 MONTH), 60),
(4, 7, 'Digene Gel 200ml', 'DIG-S093', 'Abbott India', 68.00, 110.00, 42, 'syrup', DATE_ADD(CURDATE(), INTERVAL 7 MONTH), 15),
(5, 12, 'Metformin 500mg', 'MET-D332', 'USV Pvt Ltd', 1.30, 2.80, 310, 'tablet', DATE_ADD(CURDATE(), INTERVAL 20 MONTH), 75),
(5, 2, 'Glimepiride 1mg', 'GLI-D088', 'Micro Labs', 2.40, 5.20, 95, 'tablet', DATE_ADD(CURDATE(), INTERVAL 29 DAY), 35),
(6, 4, 'Amlodipine 5mg', 'AML-H099', 'Lupin Ltd', 0.90, 2.00, 180, 'tablet', DATE_ADD(CURDATE(), INTERVAL 19 MONTH), 60),
(6, 12, 'Atorvastatin 10mg', 'ATO-H120', 'Glenmark', 2.80, 6.00, 55, 'tablet', DATE_ADD(CURDATE(), INTERVAL 10 MONTH), 50),
(7, 3, 'Vitamin D3 60000 IU', 'VTD-V633', 'Intas Pharma', 12.50, 25.00, 86, 'capsule', DATE_ADD(CURDATE(), INTERVAL 15 MONTH), 25),
(7, 15, 'B-Complex Capsules', 'BCP-V734', 'Cipla Health', 1.80, 4.00, 190, 'capsule', DATE_ADD(CURDATE(), INTERVAL 14 MONTH), 50),
(8, 10, 'Benadryl Cough Syrup', 'BEN-C302', 'Johnson & Johnson', 48.00, 82.00, 28, 'syrup', DATE_ADD(CURDATE(), INTERVAL 22 DAY), 20),
(8, 13, 'Dolo Cold Tablet', 'DCT-C451', 'Micro Labs', 2.10, 4.80, 65, 'tablet', DATE_ADD(CURDATE(), INTERVAL 8 MONTH), 45),
(9, 15, 'Betadine Ointment 20g', 'BET-S810', 'Win Medicare', 34.00, 58.00, 16, 'ointment', DATE_ADD(CURDATE(), INTERVAL 12 MONTH), 20),
(9, 7, 'Clotrimazole Cream 15g', 'CLO-S118', 'GSK Pharma', 25.00, 48.00, 50, 'ointment', DATE_ADD(CURDATE(), INTERVAL 4 MONTH), 18),
(10, 11, 'Ciplox Eye Drops', 'CIP-E902', 'Cipla Ltd', 18.00, 36.00, 40, 'drops', DATE_ADD(CURDATE(), INTERVAL 28 DAY), 15),
(2, 14, 'Cefixime 200mg', 'CEF-C208', 'Macleods Pharma', 7.50, 13.50, 22, 'tablet', DATE_ADD(CURDATE(), INTERVAL 6 MONTH), 30);

INSERT INTO customers (name, phone, email, address) VALUES
('Aarav Sharma', '9000001001', 'aarav@example.com', '101 Rose Avenue, Pune'),
('Isha Patel', '9000001002', 'isha@example.com', '22 Lotus Colony, Mumbai'),
('Kabir Khan', '9000001003', 'kabir@example.com', '11 Green Park, Delhi'),
('Meera Joshi', '9000001004', 'meera@example.com', '54 Lake Road, Nashik'),
('Rohan Verma', '9000001005', 'rohan@example.com', '8 City Center, Jaipur'),
('Ananya Rao', '9000001006', 'ananya@example.com', '19 Temple Street, Bengaluru'),
('Vikram Singh', '9000001007', 'vikram@example.com', '76 Ring Road, Indore'),
('Priya Nair', '9000001008', 'priya@example.com', '44 Beach Road, Kochi'),
('Nikhil Gupta', '9000001009', 'nikhil@example.com', '16 Hill View, Nagpur'),
('Sara Thomas', '9000001010', 'sara@example.com', '90 Church Road, Chennai'),
('Aditya Menon', '9000001011', 'aditya@example.com', '12 Garden Lane, Hyderabad'),
('Kavya Reddy', '9000001012', 'kavya@example.com', '37 Jubilee Hills, Hyderabad'),
('Arjun Das', '9000001013', 'arjun@example.com', '70 Park Street, Kolkata'),
('Sneha Kulkarni', '9000001014', 'sneha@example.com', '28 FC Road, Pune'),
('Dev Malhotra', '9000001015', 'dev@example.com', '6 Palace Road, Jaipur'),
('Tara Bose', '9000001016', 'tara@example.com', '84 Salt Lake, Kolkata'),
('Manav Shah', '9000001017', 'manav@example.com', '10 Ring Road, Surat'),
('Ritika Sen', '9000001018', 'ritika@example.com', '31 Camac Street, Kolkata'),
('Om Prakash', '9000001019', 'om@example.com', '43 Civil Lines, Lucknow'),
('Fatima Ali', '9000001020', 'fatima@example.com', '17 Charminar Road, Hyderabad');

INSERT INTO purchase_orders (supplier_id, order_date, status, total_amount, notes, received_date, created_by) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 18 DAY), 'received', 4800.00, 'Regular analgesic stock refill', DATE_SUB(CURDATE(), INTERVAL 15 DAY), 1),
(2, DATE_SUB(CURDATE(), INTERVAL 14 DAY), 'received', 6200.00, 'Diabetes and antibiotics refill', DATE_SUB(CURDATE(), INTERVAL 11 DAY), 1),
(3, DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'pending', 3300.00, 'Vitamin stock order', NULL, 1),
(4, DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'received', 2750.00, 'Cardiac stock refill', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 1),
(6, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'pending', 2100.00, 'Cold and allergy medicines', NULL, 1),
(7, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'received', 1950.00, 'Antacid and skin care stock', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 1),
(11, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'pending', 1440.00, 'Eye care reorder', NULL, 1),
(15, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'pending', 2280.00, 'Dermatology creams refill', NULL, 1);

INSERT INTO purchase_order_items (purchase_order_id, medicine_id, quantity, purchase_price, line_total) VALUES
(1, 1, 300, 0.80, 240.00),
(1, 2, 180, 1.60, 288.00),
(2, 3, 120, 5.80, 696.00),
(2, 9, 260, 1.30, 338.00),
(3, 13, 100, 12.50, 1250.00),
(3, 14, 250, 1.80, 450.00),
(4, 11, 240, 0.90, 216.00),
(4, 12, 100, 2.80, 280.00),
(5, 5, 200, 0.65, 130.00),
(5, 16, 120, 2.10, 252.00),
(6, 7, 150, 2.20, 330.00),
(6, 18, 60, 25.00, 1500.00),
(7, 19, 80, 18.00, 1440.00),
(8, 17, 40, 34.00, 1360.00),
(8, 18, 35, 25.00, 875.00);

INSERT INTO sales (invoice_number, customer_id, customer_name, subtotal, discount_amount, gst_amount, grand_total, payment_method, sale_date, created_by) VALUES
('INV-SEED-0001', 1, 'Aarav Sharma', 30.00, 0.00, 1.50, 31.50, 'cash', DATE_SUB(NOW(), INTERVAL 6 DAY), 2),
('INV-SEED-0002', 2, 'Isha Patel', 32.00, 2.00, 1.50, 31.50, 'upi', DATE_SUB(NOW(), INTERVAL 6 DAY), 2),
('INV-SEED-0003', 3, 'Kabir Khan', 47.50, 0.00, 2.38, 49.88, 'card', DATE_SUB(NOW(), INTERVAL 5 DAY), 2),
('INV-SEED-0004', 4, 'Meera Joshi', 56.00, 3.00, 2.65, 55.65, 'cash', DATE_SUB(NOW(), INTERVAL 5 DAY), 2),
('INV-SEED-0005', 5, 'Rohan Verma', 24.00, 0.00, 1.20, 25.20, 'upi', DATE_SUB(NOW(), INTERVAL 4 DAY), 2),
('INV-SEED-0006', 6, 'Ananya Rao', 24.00, 1.00, 1.15, 24.15, 'cash', DATE_SUB(NOW(), INTERVAL 4 DAY), 2),
('INV-SEED-0007', 7, 'Vikram Singh', 45.00, 0.00, 2.25, 47.25, 'card', DATE_SUB(NOW(), INTERVAL 3 DAY), 2),
('INV-SEED-0008', 8, 'Priya Nair', 110.00, 5.00, 5.25, 110.25, 'upi', DATE_SUB(NOW(), INTERVAL 3 DAY), 2),
('INV-SEED-0009', 9, 'Nikhil Gupta', 42.00, 0.00, 2.10, 44.10, 'cash', DATE_SUB(NOW(), INTERVAL 2 DAY), 2),
('INV-SEED-0010', 10, 'Sara Thomas', 52.00, 2.00, 2.50, 52.50, 'upi', DATE_SUB(NOW(), INTERVAL 2 DAY), 2),
('INV-SEED-0011', 11, 'Aditya Menon', 40.00, 0.00, 2.00, 42.00, 'card', DATE_SUB(NOW(), INTERVAL 1 DAY), 2),
('INV-SEED-0012', 12, 'Kavya Reddy', 60.00, 0.00, 3.00, 63.00, 'cash', DATE_SUB(NOW(), INTERVAL 1 DAY), 2),
('INV-SEED-0013', 13, 'Arjun Das', 50.00, 5.00, 2.25, 47.25, 'upi', NOW(), 2),
('INV-SEED-0014', 14, 'Sneha Kulkarni', 40.00, 0.00, 2.00, 42.00, 'cash', NOW(), 2),
('INV-SEED-0015', 15, 'Dev Malhotra', 82.00, 4.00, 3.90, 81.90, 'card', NOW(), 2),
('INV-SEED-0016', 16, 'Tara Bose', 48.00, 0.00, 2.40, 50.40, 'upi', NOW(), 2),
('INV-SEED-0017', 17, 'Manav Shah', 58.00, 3.00, 2.75, 57.75, 'cash', NOW(), 2),
('INV-SEED-0018', 18, 'Ritika Sen', 96.00, 6.00, 4.50, 94.50, 'upi', NOW(), 2),
('INV-SEED-0019', 19, 'Om Prakash', 72.00, 0.00, 3.60, 75.60, 'card', NOW(), 2),
('INV-SEED-0020', 20, 'Fatima Ali', 67.50, 2.50, 3.25, 68.25, 'cash', NOW(), 2);

INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, line_total) VALUES
(1, 1, 20, 1.50, 30.00),
(2, 2, 10, 3.20, 32.00),
(3, 3, 5, 9.50, 47.50),
(4, 4, 4, 14.00, 56.00),
(5, 5, 20, 1.20, 24.00),
(6, 6, 10, 2.40, 24.00),
(7, 7, 10, 4.50, 45.00),
(8, 8, 1, 110.00, 110.00),
(9, 9, 15, 2.80, 42.00),
(10, 10, 10, 5.20, 52.00),
(11, 11, 20, 2.00, 40.00),
(12, 12, 10, 6.00, 60.00),
(13, 13, 2, 25.00, 50.00),
(14, 14, 10, 4.00, 40.00),
(15, 15, 1, 82.00, 82.00),
(16, 16, 10, 4.80, 48.00),
(17, 17, 1, 58.00, 58.00),
(18, 18, 2, 48.00, 96.00),
(19, 19, 2, 36.00, 72.00),
(20, 20, 5, 13.50, 67.50);

INSERT INTO prescriptions (customer_id, doctor_name, medicines_prescribed, prescription_date, notes) VALUES
(1, 'Dr. Kavita Shah', 'Paracetamol 500mg twice daily for 3 days', DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'Fever follow-up if symptoms continue'),
(2, 'Dr. Milan Rao', 'Cetirizine 10mg once at night', DATE_SUB(CURDATE(), INTERVAL 18 DAY), 'Seasonal allergy'),
(3, 'Dr. Anita Menon', 'Amoxicillin 500mg three times daily for 5 days', DATE_SUB(CURDATE(), INTERVAL 16 DAY), 'Complete full course'),
(4, 'Dr. Sameer Nair', 'Pantoprazole 40mg before breakfast', DATE_SUB(CURDATE(), INTERVAL 14 DAY), 'Acidity'),
(5, 'Dr. Harish Kulkarni', 'Metformin 500mg twice daily', DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'Sugar monitoring advised'),
(6, 'Dr. Reena Thomas', 'Vitamin D3 weekly for 8 weeks', DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Vitamin deficiency'),
(7, 'Dr. Prakash Iyer', 'Amlodipine 5mg once daily', DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'BP check after 2 weeks'),
(8, 'Dr. Nidhi Desai', 'Benadryl syrup 10ml at night', DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'Dry cough'),
(9, 'Dr. Rakesh Jain', 'Betadine ointment apply twice daily', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Minor wound'),
(10, 'Dr. Faiza Ali', 'Ciplox eye drops one drop four times daily', DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'Eye infection'),
(11, 'Dr. Asha Kapoor', 'Atorvastatin 10mg at night', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Lipid control'),
(12, 'Dr. Suresh Patil', 'Glimepiride 1mg before breakfast', CURDATE(), 'Diabetes care');
