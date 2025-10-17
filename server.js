const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PRODUCTS_FILE = path.join(__dirname, 'products.json');

app.use(express.json());

const readProductsFromFile = () => {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([], null, 2));
      return [];
    }
    
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading products file:', error.message);
    return [];
  }
};

const writeProductsToFile = (products) => {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing to products file:', error.message);
    return false;
  }
};

const getNextId = (products) => {
  if (products.length === 0) return 1;
  return Math.max(...products.map(p => p.id)) + 1;
};

const validateProductData = (data, isUpdate = false) => {
  const errors = [];
  
  if (!isUpdate && !data.name) {
    errors.push('Name is required');
  }
  
  if (!isUpdate && (data.price === undefined || data.price === null)) {
    errors.push('Price is required');
  }
  
  if (data.name && typeof data.name !== 'string') {
    errors.push('Name must be a string');
  }
  
  if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) {
    errors.push('Price must be a positive number');
  }
  
  if (data.inStock !== undefined && typeof data.inStock !== 'boolean') {
    errors.push('inStock must be a boolean');
  }
  
  return errors;
};

app.get('/products', (req, res) => {
  try {
    const products = readProductsFromFile();
    res.json({
      success: true,
      data: products,
      count: products.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

app.get('/products/instock', (req, res) => {
  try {
    const products = readProductsFromFile();
    const inStockProducts = products.filter(product => product.inStock === true);
    
    res.json({
      success: true,
      data: inStockProducts,
      count: inStockProducts.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

app.post('/products', (req, res) => {
  try {
    const { name, price, inStock = true } = req.body;
    
    const validationErrors = validateProductData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    const products = readProductsFromFile();
    
    const newProduct = {
      id: getNextId(products),
      name: name.trim(),
      price: Number(price),
      inStock: Boolean(inStock)
    };
    
    // Add to products array
    products.push(newProduct);
    
    // Write back to file
    const writeSuccess = writeProductsToFile(products);
    if (!writeSuccess) {
      return res.status(500).json({
        success: false,
        message: 'Failed to save product'
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: newProduct
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// PUT /products/:id - update an existing product
app.put('/products/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    
    // Validate ID
    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }
    
    // Validate input data
    const validationErrors = validateProductData(req.body, true);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    // Read existing products
    const products = readProductsFromFile();
    
    // Find product by ID
    const productIndex = products.findIndex(p => p.id === productId);
    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Product with ID ${productId} not found`
      });
    }
    
    // Update product with provided fields
    const updatedProduct = { ...products[productIndex] };
    
    if (req.body.name !== undefined) {
      updatedProduct.name = req.body.name.trim();
    }
    if (req.body.price !== undefined) {
      updatedProduct.price = Number(req.body.price);
    }
    if (req.body.inStock !== undefined) {
      updatedProduct.inStock = Boolean(req.body.inStock);
    }
    
    // Replace in array
    products[productIndex] = updatedProduct;
    
    // Write back to file
    const writeSuccess = writeProductsToFile(products);
    if (!writeSuccess) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update product'
      });
    }
    
    res.json({
      success: true,
      message: 'Product updated successfully',
      data: updatedProduct
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// DELETE /products/:id - delete a product
app.delete('/products/:id', (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    
    // Validate ID
    if (isNaN(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }
    
    // Read existing products
    const products = readProductsFromFile();
    
    // Find product by ID
    const productIndex = products.findIndex(p => p.id === productId);
    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        message: `Product with ID ${productId} not found`
      });
    }
    
    // Get product name for response
    const deletedProduct = products[productIndex];
    
    // Remove product from array
    products.splice(productIndex, 1);
    
    // Write back to file
    const writeSuccess = writeProductsToFile(products);
    if (!writeSuccess) {
      return res.status(500).json({
        success: false,
        message: 'Failed to delete product'
      });
    }
    
    res.json({
      success: true,
      message: `Product "${deletedProduct.name}" with ID ${productId} deleted successfully`,
      deletedProduct: deletedProduct
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// Handle 404 for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Product Inventory API server is running on port ${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  GET    http://localhost:${PORT}/products`);
  console.log(`  GET    http://localhost:${PORT}/products/instock`);
  console.log(`  POST   http://localhost:${PORT}/products`);
  console.log(`  PUT    http://localhost:${PORT}/products/:id`);
  console.log(`  DELETE http://localhost:${PORT}/products/:id`);
});

module.exports = app;