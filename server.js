const express = require('express');
const multer = require('multer');
const exceljs = require('exceljs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// ==========================================
// 1. MIDDLEWARES & STATIC SETTINGS
// ==========================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public')); // Serves HTML, Photos, and PDFs

// ==========================================
// 2. STATIC / SIMULATED DATA (In-Memory Database)
// ==========================================
const users = [
    { username: 'admin@inspire.com', password: 'admin123', role: 'admin' },
    { username: 'teacher@inspire.com', password: 'teacher123', role: 'teacher' }
];

// Shuruat ke liye thoda sample data daal diya hai
let teachersDatabase = [
    { id: 1, name: "Arif Khan", email: "arif@inspire.com", phone: "9876543210", salary: "35000", photo: "sample.jpg", aadhar: "sample.pdf", status: "Active" }
];
let studentCount = 450; 
let currentNotice = "Welcome to INSPIRE EDUCATIONAL ACADEMY Portal!";

// ==========================================
// 3. MULTER STORAGE CONFIGURATION (File Uploads)
// ==========================================
// Isse photo aur aadhar 'public/uploads' folder me automatically save honge
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// ==========================================
// 4. API ENDPOINTS (AUTHENTICATION)
// ==========================================
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        if (user.role === 'admin') {
            res.redirect('/admin-dashboard.html');
        } else if (user.role === 'teacher') {
            res.redirect('/teacher-dashboard.html');
        }
    } else {
        res.send(`<script>alert("Invalid Username or Password!"); window.location.href="/index.html";</script>`);
    }
});

// ==========================================
// 5. API ENDPOINTS (ADMIN PORTAL)
// ==========================================
app.get('/api/admin/dashboard-stats', (req, res) => {
    res.json({
        totalTeachers: teachersDatabase.length,
        totalStudents: studentCount
    });
});

app.post('/api/admin/register-teacher', upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'aadhar', maxCount: 1 }]), (req, res) => {
    try {
        const { name, email, phone, salary } = req.body;
        const photoFile = req.files['photo'] ? req.files['photo'].filename : null;
        const aadharFile = req.files['aadhar'] ? req.files['aadhar'].filename : null;

        const newTeacher = {
            id: teachersDatabase.length + 1,
            name, email, phone, salary,
            photo: photoFile, aadhar: aadharFile,
            status: "Active"
        };
        teachersDatabase.push(newTeacher); // Array me data save ho raha hai
        
        res.send(`<script>alert("Teacher Registered Successfully!"); window.location.href="/admin-dashboard.html";</script>`);
    } catch (error) {
        res.status(500).send("Error saving teacher data.");
    }
});

app.get('/api/admin/export-teachers', async (req, res) => {
    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet('Teachers List');

    worksheet.columns = [
        { header: 'ID', key: 'id', width: 10 },
        { header: 'Full Name', key: 'name', width: 25 },
        { header: 'Email Address', key: 'email', width: 25 },
        { header: 'Phone Number', key: 'phone', width: 15 },
        { header: 'Salary (INR)', key: 'salary', width: 15 },
        { header: 'Status', key: 'status', width: 12 }
    ];

    teachersDatabase.forEach(teacher => { worksheet.addRow(teacher); });
    worksheet.getRow(1).font = { bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Inspire_Academy_Teachers.xlsx');

    await workbook.xlsx.write(res);
    res.end();
});

app.post('/api/admin/post-update', (req, res) => {
    currentNotice = req.body.notice;
    res.send(`<script>alert("Notice Board Updated!"); window.location.href="/admin-dashboard.html";</script>`);
});

// ==========================================
// 6. API ENDPOINTS (TEACHER PORTAL)
// ==========================================
app.get('/api/general/get-notice', (req, res) => {
    res.json({ currentNotice });
});

app.post('/api/teacher/save-attendance', (req, res) => {
    console.log("Attendance Received Data:", req.body);
    res.send(`<script>alert("Attendance Saved Successfully!"); window.location.href="/teacher-dashboard.html";</script>`);
});

app.post('/api/teacher/submit-marks', (req, res) => {
    const { student_id, exam_type, subject, marks_obtained, grade } = req.body;
    console.log(`Saving Marks - ID: ${student_id}, Subject: ${subject}, Grade: ${grade}`);
    res.send(`<script>alert("Student Marks & Grade Uploaded!"); window.location.href="/teacher-dashboard.html";</script>`);
});

// ==========================================
// 7. START SERVER
// ==========================================
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
