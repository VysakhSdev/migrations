const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_packages
const packageSchema = new mongoose.Schema({
  pk_id: { type: Number, required: true, unique: true, index: true },
  pk_name: { type: String, required: true },
  pk_rate: { type: Number, required: true, index: true },
  pk_validity: { type: Number, required: true, index: true },
  pk_cntlimit: { type: Number, required: true, index: true },
  pk_msglimit: { type: Number, required: true, index: true },
  pk_details: { type: String },
  pk_commisi: { type: Number, default: 0 }
}, { collection: 'packages' });

// Create MongoDB model
const Package = mongoose.model('Package', packageSchema);

// MySQL and MongoDB connection configurations
const mysqlConfig = {
  host: 'localhost', // Update with your MySQL host
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

const mongoUri = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

// Batch size for processing
const BATCH_SIZE = 40000;

// Main migration function
async function migratePackagesData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_packages');
    const totalRecords = countResult[0].count;
    console.log(`Total package records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing package batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_packages LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Convert Decimal fields to Number for MongoDB
      const mongoDocs = rows.map(row => ({
        ...row,
        pk_rate: parseFloat(row.pk_rate),
        pk_commisi: row.pk_commisi ? parseFloat(row.pk_commisi) : 0
      }));

      // Insert batch into MongoDB
      try {
        await Package.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated package batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in package batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Package.create(doc);
          } catch (docError) {
            console.error(`Error inserting package document with pk_id ${doc.pk_id}:`, docError.message);
          }
        }
      }
    }


    console.log('Package migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Package migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migratePackagesData();