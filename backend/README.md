# LoadMatch Backend - Smart Truck Loading Optimization System

Backend API for the LoadMatch logistics optimization platform.

## 🚀 Features

- **User Authentication**: JWT-based authentication with role-based access control
- **Truck Management**: Dealers can add and manage their truck fleet
- **Shipment Optimization**: Intelligent matching algorithm for finding best-fit trucks
- **Booking System**: Complete workflow from request to delivery tracking
- **Real-time Tracking**: Track shipments through their entire journey
- **Analytics**: Performance metrics, CO2 savings, and utilization reports

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Express Validator
- **Security**: Helmet, bcryptjs

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

## 🔧 Installation

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Configure your `.env` file:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/loadmatch
JWT_SECRET=your_secret_key_here
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

4. Start MongoDB:
```bash
# Make sure MongoDB is running on your system
mongod
```

## 🚀 Running the Server

### Development mode (with auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

The server will start on `http://localhost:5000`

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/password` - Change password

### Trucks (Dealer)
- `GET /api/trucks` - Get all trucks
- `GET /api/trucks/my-trucks` - Get dealer's trucks
- `POST /api/trucks` - Add new truck
- `PUT /api/trucks/:id` - Update truck
- `DELETE /api/trucks/:id` - Delete truck
- `GET /api/trucks/analytics/stats` - Get analytics

### Shipments (Warehouse)
- `GET /api/shipments/my-shipments` - Get warehouse shipments
- `POST /api/shipments` - Create shipment
- `POST /api/shipments/:id/optimize` - Run optimization
- `PUT /api/shipments/:id/select-truck` - Select truck
- `DELETE /api/shipments/:id` - Cancel shipment

### Bookings
- `GET /api/bookings/warehouse` - Get warehouse bookings
- `GET /api/bookings/dealer` - Get dealer bookings
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/:id/approve` - Approve booking (Dealer)
- `PUT /api/bookings/:id/reject` - Reject booking (Dealer)
- `PUT /api/bookings/:id/status` - Update status/tracking

## 🔐 User Roles

- **Warehouse**: Can create shipments, run optimization, book trucks
- **Dealer**: Can add trucks, manage bookings, track deliveries
- **Admin**: Full system access

## 🧪 Testing the API

Use tools like Postman or Thunder Client to test the API endpoints.

Sample registration request:
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@warehouse.com",
  "password": "password123",
  "role": "warehouse",
  "phone": "+1234567890",
  "company": "ABC Warehouse",
  "address": {
    "city": "New York",
    "state": "NY",
    "country": "USA"
  }
}
```

## 📊 Database Models

- **User**: User accounts (warehouse/dealer/admin)
- **Truck**: Truck fleet information
- **Shipment**: Shipment details and optimization results
- **Booking**: Booking requests and tracking

## 🌟 Optimization Engine

The system uses a multi-parameter scoring algorithm:
- **Utilization Score** (35%): Optimal truck capacity usage
- **Distance Score** (25%): Route matching
- **Cost Efficiency** (25%): Transportation cost optimization
- **CO2 Impact** (15%): Environmental impact reduction

## 📝 License

MIT
