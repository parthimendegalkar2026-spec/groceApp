import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';

type Category = 'All' | 'Leafy' | 'Root' | 'Fruits';
type Screen = 'Home' | 'Order' | 'Account';

interface Item {
  id: string;
  name: string;
  category: 'Leafy' | 'Root' | 'Fruits';
  price: number;
  icon: string;
}

const ITEMS: Item[] = [
  { id: '1', name: 'Spinach (250g)', category: 'Leafy', price: 25, icon: '🥬' },
  { id: '2', name: 'Coriander (100g)', category: 'Leafy', price: 15, icon: '🌿' },
  { id: '3', name: 'Onion (1kg)', category: 'Root', price: 40, icon: '🧅' },
  { id: '4', name: 'Potato (1kg)', category: 'Root', price: 35, icon: '🥔' },
  { id: '5', name: 'Carrot (500g)', category: 'Root', price: 30, icon: '🥕' },
  { id: '6', name: 'Banana (6 pcs)', category: 'Fruits', price: 45, icon: '🍌' },
  { id: '7', name: 'Apple (1kg)', category: 'Fruits', price: 140, icon: '🍎' },
];

const CATEGORIES: Category[] = ['All', 'Leafy', 'Root', 'Fruits'];

export default function App() {
  // Firebase Authentication State
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSignUp, setIsSignUp] = useState<boolean>(false);

  // GreenMart Store State
  const [screen, setScreen] = useState<Screen>('Home');
  const [selectedTab, setSelectedTab] = useState<Category>('All');
  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [address, setAddress] = useState<string>('Ponda, Goa - 403401');
  const [orderHistory, setOrderHistory] = useState<string[]>([]);

  // Listen to Firebase login/logout changes
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(currentUser => {
      setUser(currentUser);
    });
    return unsubscribe;
  }, []);

  const handleAuthentication = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter both email and password.');
      return;
    }
    try {
      if (isSignUp) {
        await auth().createUserWithEmailAndPassword(email.trim(), password);
        Alert.alert('Account Created', 'Welcome to GreenMart!');
      } else {
        await auth().signInWithEmailAndPassword(email.trim(), password);
      }
      setEmail('');
      setPassword('');
    } catch (error: any) {
      Alert.alert('Authentication Error', error.message);
    }
  };

  const handleLogout = async () => {
    await auth().signOut();
    setCart({});
    setScreen('Home');
  };

  // ==================== LOGIN / REGISTER SCREEN ====================
  if (!user) {
    return (
      <View style={styles.authContainer}>
        <StatusBar backgroundColor="#1B5E20" barStyle="light-content" />
        <Text style={styles.authBrand}>🥬 GreenMart</Text>
        <Text style={styles.authSubtitle}>
          {isSignUp ? 'Create a New Account' : 'Sign In to Continue'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={[styles.input, { marginTop: 10 }]}
          placeholder="Password (min 6 characters)"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, { marginTop: 16 }]}
          onPress={handleAuthentication}
        >
          <Text style={styles.primaryBtnText}>
            {isSignUp ? 'Register' : 'Login'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchBtn}
          onPress={() => setIsSignUp(!isSignUp)}
        >
          <Text style={styles.switchText}>
            {isSignUp
              ? 'Already have an account? Login'
              : 'New user? Create an account'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ==================== MAIN GREENMART APP ====================
  const changeQty = (id: string, change: number) => {
    setCart(prev => {
      const count = (prev[id] || 0) + change;
      const updated = { ...prev };
      if (count <= 0) {
        delete updated[id];
      } else {
        updated[id] = count;
      }
      return updated;
    });
  };

  const visibleItems = ITEMS.filter(
    item => selectedTab === 'All' || item.category === selectedTab
  );

  const cartItems = ITEMS.filter(item => (cart[item.id] || 0) > 0);
  const totalCount = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.price * (cart[item.id] || 0),
    0
  );

  const handlePlaceOrder = () => {
    if (cartItems.length === 0) {
      Alert.alert('Cart Empty', 'Add items from Home before placing an order.');
      return;
    }
    const receipt = `Order #${orderHistory.length + 101} • ₹${totalPrice} (${totalCount} items)`;
    setOrderHistory(prev => [receipt, ...prev]);
    setCart({});
    Alert.alert('Order Confirmed', receipt);
    setScreen('Account');
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#1B5E20" barStyle="light-content" />

      {/* Top App Bar */}
      <View style={styles.header}>
        <Text style={styles.logo}>GreenMart</Text>
        <TouchableOpacity onPress={() => setScreen('Order')}>
          <Text style={styles.cartBadge}>Cart ({totalCount})</Text>
        </TouchableOpacity>
      </View>

      {/* SCREEN 1: HOMEPAGE */}
      {screen === 'Home' && (
        <View style={styles.content}>
          {/* Top Vegetable Category Tabs */}
          <View style={styles.tabRow}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.tab, selectedTab === cat && styles.activeTab]}
                onPress={() => setSelectedTab(cat)}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    selectedTab === cat && styles.activeTabLabel,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Grocery List */}
          <FlatList
            data={visibleItems}
            keyExtractor={item => item.id}
            renderItem={({ item }) => {
              const qty = cart[item.id] || 0;
              return (
                <View style={styles.card}>
                  <Text style={styles.icon}>{item.icon}</Text>
                  <View style={styles.details}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemPrice}>₹{item.price}</Text>
                  </View>
                  <View style={styles.counter}>
                    <TouchableOpacity
                      style={styles.btnSmall}
                      onPress={() => changeQty(item.id, -1)}
                    >
                      <Text style={styles.btnSmallText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.qty}>{qty}</Text>
                    <TouchableOpacity
                      style={styles.btnSmall}
                      onPress={() => changeQty(item.id, 1)}
                    >
                      <Text style={styles.btnSmallText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
        </View>
      )}

      {/* SCREEN 2: ORDER PLACING PAGE */}
      {screen === 'Order' && (
        <View style={styles.content}>
          <Text style={styles.title}>Order Summary</Text>
          {cartItems.length === 0 ? (
            <Text style={styles.muted}>Your basket is empty.</Text>
          ) : (
            <>
              {cartItems.map(item => (
                <View key={item.id} style={styles.orderRow}>
                  <Text style={styles.itemName}>
                    {item.name} × {cart[item.id]}
                  </Text>
                  <Text style={styles.itemPrice}>
                    ₹{item.price * (cart[item.id] || 0)}
                  </Text>
                </View>
              ))}

              <Text style={styles.label}>Delivery Address</Text>
              <TextInput
                style={styles.input}
                value={address}
                onChangeText={setAddress}
                placeholder="Enter delivery address"
              />

              <Text style={styles.total}>Grand Total: ₹{totalPrice}</Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={handlePlaceOrder}>
                <Text style={styles.primaryBtnText}>Confirm & Place Order</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* SCREEN 3: ACCOUNT INFO PAGE */}
      {screen === 'Account' && (
        <View style={styles.content}>
          <Text style={styles.title}>Account Details</Text>
          <View style={styles.profileBox}>
            <Text style={styles.itemName}>Parthi Mendegalkar</Text>
            <Text style={styles.muted}>Email: {user.email}</Text>
            <Text style={styles.muted}>Mobile: +91 98765 43210</Text>
            <Text style={styles.muted}>Address: {address}</Text>
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.primaryBtnText}>Logout</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Recent Orders</Text>
          {orderHistory.length === 0 ? (
            <Text style={styles.muted}>No orders placed yet.</Text>
          ) : (
            orderHistory.map((entry, index) => (
              <View key={index} style={styles.historyCard}>
                <Text style={styles.itemName}>{entry}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {(['Home', 'Order', 'Account'] as Screen[]).map(nav => (
          <TouchableOpacity
            key={nav}
            style={styles.navTab}
            onPress={() => setScreen(nav)}
          >
            <Text
              style={[
                styles.navText,
                screen === nav && styles.activeNavText,
              ]}
            >
              {nav}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F4F6F5',
  },
  authBrand: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1B5E20',
    textAlign: 'center',
    marginBottom: 6,
  },
  authSubtitle: {
    fontSize: 16,
    color: '#444444',
    textAlign: 'center',
    marginBottom: 20,
  },
  switchBtn: { marginTop: 14, alignItems: 'center' },
  switchText: { color: '#1B5E20', fontWeight: '600' },
  container: { flex: 1, backgroundColor: '#F4F6F5' },
  header: {
    backgroundColor: '#1B5E20',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: { color: '#FFFFFF', fontSize: 19, fontWeight: 'bold' },
  cartBadge: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  content: { flex: 1, padding: 14 },
  tabRow: { flexDirection: 'row', marginBottom: 12 },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: '#E0E4E2',
    borderRadius: 16,
    marginRight: 8,
  },
  activeTab: { backgroundColor: '#1B5E20' },
  tabLabel: { color: '#333333', fontWeight: '600' },
  activeTabLabel: { color: '#FFFFFF' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  icon: { fontSize: 28, marginRight: 12 },
  details: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#222222' },
  itemPrice: { fontSize: 14, fontWeight: 'bold', color: '#1B5E20', marginTop: 2 },
  counter: { flexDirection: 'row', alignItems: 'center' },
  btnSmall: {
    backgroundColor: '#1B5E20',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSmallText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  qty: { marginHorizontal: 10, fontSize: 15, fontWeight: 'bold' },
  title: { fontSize: 18, fontWeight: 'bold', color: '#222222', marginBottom: 12 },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    padding: 10,
  },
  total: { fontSize: 17, fontWeight: 'bold', marginVertical: 14, color: '#111111' },
  primaryBtn: {
    backgroundColor: '#1B5E20',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutBtn: {
    backgroundColor: '#C62828',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  profileBox: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  muted: { color: '#666666', fontSize: 13, marginTop: 4 },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderColor: '#DDDDDD',
  },
  navTab: { flex: 1, padding: 14, alignItems: 'center' },
  navText: { color: '#666666', fontWeight: '600' },
  activeNavText: { color: '#1B5E20', fontWeight: 'bold' },
});