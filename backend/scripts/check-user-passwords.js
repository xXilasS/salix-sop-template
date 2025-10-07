#!/usr/bin/env node

const mongoose = require('mongoose');
require('dotenv').config();

async function checkUserPasswords() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    const User = require('../src/models/User');
    const users = await User.find().select('+password');
    
    console.log('Current users and their password hashes:');
    for (const user of users) {
      console.log(`${user.name} (${user.email}): ${user.password ? 'HAS PASSWORD' : 'NO PASSWORD'}`);
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkUserPasswords();
