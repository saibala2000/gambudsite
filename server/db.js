const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

function defaultData() {
  return {
    admin: {
      username: process.env.ADMIN_USERNAME || 'admin',
      passwordHash: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10)
    },
    content: {
      logo: '/uploads/logo-default.svg',
      companyName: 'GAMBUD Enterprises',
      hero: {
        title: 'Building Tomorrow, Today',
        subtitle: 'GAMBUD Enterprises delivers reliable, innovative solutions tailored to your business needs.',
        video: null
      },
      about: {
        heading: 'About Our Company',
        body: 'GAMBUD Enterprises has spent years building a reputation for quality, integrity, and results. We combine deep industry expertise with a client-first approach to deliver solutions that make a real difference. Our team is committed to craftsmanship, transparency, and long-term partnerships with everyone we serve.'
      },
      contactInfo: {
        address: '123 Business Avenue, Suite 100, Your City, ST 00000',
        phone: '+1 (555) 123-4567',
        email: 'info@gambudenterprises.com'
      }
    },
    services: [
      {
        id: 1,
        title: 'Consulting',
        description: 'Strategic guidance to help your business grow, backed by decades of combined experience.',
        icon: '💡'
      },
      {
        id: 2,
        title: 'Project Management',
        description: 'End-to-end project delivery with clear timelines, transparent communication, and dependable results.',
        icon: '📋'
      },
      {
        id: 3,
        title: 'Maintenance & Support',
        description: 'Ongoing support to keep your operations running smoothly, whenever you need us.',
        icon: '🛠️'
      }
    ],
    media: [],
    customers: [],
    nextIds: {
      service: 4,
      media: 1,
      customer: 1
    }
  };
}

let data;

function load() {
  if (!fs.existsSync(DB_PATH)) {
    data = defaultData();
    save();
  } else {
    data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  }
  return data;
}

function save() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function getData() {
  return data;
}

load();

module.exports = { getData, save, load };
