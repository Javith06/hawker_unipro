// components/POSSalesReport.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import API from '../api';

interface Props {
  visible: boolean;
  onClose: () => void;
  selectedFilter: string;
  onFilterChange: (filter: string) => void;
  startDate: Date;
  endDate: Date;
  onStartDateChange: (date: Date) => void;
  onEndDateChange: (date: Date) => void;
  onApplyCustomFilter: () => void;
  theme: any;
  t: any;
  isMobile: boolean;
}

const POSSalesReport: React.FC<Props> = ({
  visible,
  onClose,
  selectedFilter,
  onFilterChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onApplyCustomFilter,
  theme,
  t,
  isMobile
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [pickerType, setPickerType] = useState<'start' | 'end'>('start');
  const [tempDate, setTempDate] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'categories'>('overview');
  
  // Overview data
  const [summary, setSummary] = useState({
    totalSales: 0,
    totalRevenue: 0,
    totalItems: 0,
    paymentBreakdown: {}
  });
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  
  // Categories data
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categoryItems, setCategoryItems] = useState<any[]>([]);
  const [categoryTransactions, setCategoryTransactions] = useState<any[]>([]);
  const [showTransactions, setShowTransactions] = useState(false);
  const [categorySummary, setCategorySummary] = useState({
    totalRevenue: 0,
    totalTransactions: 0,
    totalCategories: 0,
    totalItems: 0
  });

  useEffect(() => {
    if (visible) {
      if (activeTab === 'overview') {
        loadOverviewData();
      } else {
        loadCategoryData();
      }
    }
  }, [visible, selectedFilter, startDate, endDate, activeTab]);

  // Load Overview Data
  const loadOverviewData = async () => {
    setLoading(true);
    try {
      let summaryUrl = '/sales/summary';
      if (selectedFilter === 'custom') {
        const start = startDate.toISOString().split('T')[0];
        const end = endDate.toISOString().split('T')[0];
        summaryUrl += `?filter=custom&startDate=${start}&endDate=${end}`;
      } else {
        summaryUrl += `?filter=${selectedFilter}`;
      }
      
      const summaryRes = await API.get(summaryUrl);
      setSummary(summaryRes.data);

      let salesUrl = '/sales';
      if (selectedFilter === 'custom') {
        const start = startDate.toISOString().split('T')[0];
        const end = endDate.toISOString().split('T')[0];
        salesUrl += `?filter=custom&startDate=${start}&endDate=${end}`;
      } else {
        salesUrl += `?filter=${selectedFilter}`;
      }
      
      const salesRes = await API.get(salesUrl);
      setSalesHistory(salesRes.data);
    } catch (error) {
      
    } finally {
      setLoading(false);
    }
  };

  // Load Category Data
  const loadCategoryData = async () => {
    setLoading(true);
    setSelectedCategory(null);
    setCategoryItems([]);
    setCategoryTransactions([]);
    try {
      let url = '/sales/by-category';
      const params = new URLSearchParams();
      params.append('filter', selectedFilter);
      
      if (selectedFilter === 'custom') {
        params.append('startDate', startDate.toISOString().split('T')[0]);
        params.append('endDate', endDate.toISOString().split('T')[0]);
      }
      
      const response = await API.get(`${url}?${params.toString()}`);
      
      if (response.data.success) {
        setCategories(response.data.categories || []);
        setCategorySummary(response.data.summary || {});
        
        console.log('📊 Categories loaded:', response.data.categories);
      }
    } catch (error) {
      
    } finally {
      setLoading(false);
    }
  };

  // Load Items for Selected Category
  const loadCategoryItems = async (category: string) => {
    setLoading(true);
    setSelectedCategory(category);
    setShowTransactions(false);
    try {
      let url = `/sales/category/${encodeURIComponent(category)}`;
      const params = new URLSearchParams();
      params.append('filter', selectedFilter);
      
      if (selectedFilter === 'custom') {
        params.append('startDate', startDate.toISOString().split('T')[0]);
        params.append('endDate', endDate.toISOString().split('T')[0]);
      }
      
      const response = await API.get(`${url}?${params.toString()}`);
      
      if (response.data.success) {
        setCategoryItems(response.data.items || []);
        setCategoryTransactions(response.data.transactions || []);
        
        console.log(`📦 Items in ${category}:`, response.data.items);
        console.log(`📋 Transactions in ${category}:`, response.data.transactions);
      }
    } catch (error) {
    
    } finally {
      setLoading(false);
    }
  };

  // Helper to group transactions by sale ID
  const groupTransactionsBySale = (transactions: any[]) => {
    const grouped: { [key: string]: any } = {};
    
    transactions.forEach(trans => {
      if (!grouped[trans.saleId]) {
        grouped[trans.saleId] = {
          id: trans.saleId,
          date: trans.saleDate,
          items: [],
          total: 0
        };
      }
      
      grouped[trans.saleId].items.push({
        name: trans.name,
        quantity: trans.quantity,
        price: trans.price
      });
      
      grouped[trans.saleId].total += (trans.price * trans.quantity);
    });
    
    // Convert to array and sort by date (newest first)
    return Object.values(grouped).sort((a: any, b: any) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  const openStartPicker = useCallback(() => {
    setPickerType('start');
    setTempDate(startDate);
    setShowPicker(true);
  }, [startDate]);

  const openEndPicker = useCallback(() => {
    setPickerType('end');
    setTempDate(endDate);
    setShowPicker(true);
  }, [endDate]);

  const onDateChange = useCallback((event: any, selectedDate?: Date) => {
    if (event.type === 'set' && selectedDate) {
      if (pickerType === 'start') {
        onStartDateChange(selectedDate);
      } else {
        onEndDateChange(selectedDate);
      }
    }
    setShowPicker(false);
  }, [pickerType, onStartDateChange, onEndDateChange]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.container, isMobile && styles.containerMobile, { backgroundColor: theme.background }]}>
          
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Text style={[styles.title, { color: theme.text }]}>{t.salesReport}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={[styles.closeText, { color: theme.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Tab Switcher */}
          <View style={[styles.tabContainer, { borderBottomColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'overview' && styles.activeTab, activeTab === 'overview' && { borderBottomColor: theme.primary }]}
              onPress={() => setActiveTab('overview')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'overview' ? theme.primary : theme.textSecondary }]}>
                📊 Overview
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'categories' && styles.activeTab, activeTab === 'categories' && { borderBottomColor: theme.primary }]}
              onPress={() => setActiveTab('categories')}
            >
              <Text style={[styles.tabText, { color: activeTab === 'categories' ? theme.primary : theme.textSecondary }]}>
                🏷️ Categories
              </Text>
            </TouchableOpacity>
          </View>

          {/* Filter Section */}
          <View style={styles.filterContainer}>
            {['today', 'Week', 'Month', 'Custom'].map(filter => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterBtn,
                  { 
                    backgroundColor: selectedFilter === filter ? theme.primary : theme.surface,
                    borderColor: theme.border 
                  }
                ]}
                onPress={() => onFilterChange(filter)}
              >
                <Text style={[
                  styles.filterBtnText,
                  { color: selectedFilter === filter ? '#fff' : theme.text }
                ]}>
                  {t[filter] || filter}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Custom Date Picker */}
          {selectedFilter === 'custom' && (
            <View style={[styles.customDateContainer, { backgroundColor: theme.surface }]}>
              <View style={styles.datePickerRow}>
                <Text style={[styles.dateLabel, { color: theme.text }]}>{t.startDate}</Text>
                <TouchableOpacity 
                  style={[styles.dateButton, { backgroundColor: theme.card, borderColor: theme.border }]}
                  onPress={openStartPicker}
                >
                  <Text style={[styles.dateButtonText, { color: theme.text }]}>
                    {startDate.toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.datePickerRow}>
                <Text style={[styles.dateLabel, { color: theme.text }]}>{t.endDate}</Text>
                <TouchableOpacity 
                  style={[styles.dateButton, { backgroundColor: theme.card, borderColor: theme.border }]}
                  onPress={openEndPicker}
                >
                  <Text style={[styles.dateButtonText, { color: theme.text }]}>
                    {endDate.toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={[styles.applyButton, { backgroundColor: theme.secondary }]}
                onPress={onApplyCustomFilter}
              >
                <Text style={styles.applyButtonText}>{t.applyFilter}</Text>
              </TouchableOpacity>
            </View>
          )}

          {showPicker && (
            <DateTimePicker
              value={tempDate}
              mode="date"
              display="default"
              onChange={onDateChange}
            />
          )}

          <ScrollView 
            style={styles.contentScrollView}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={true}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.primary} />
              </View>
            ) : (
              <>
                {activeTab === 'overview' ? (
                  /* ===== OVERVIEW TAB ===== */
                  <>
                    <View style={styles.summaryContainer}>
                      <View style={[styles.summaryCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>{t.totalSales}</Text>
                        <Text style={[styles.summaryValue, { color: theme.text }]}>{summary.totalSales}</Text>
                      </View>
                      <View style={[styles.summaryCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>{t.totalItems_report}</Text>
                        <Text style={[styles.summaryValue, { color: theme.text }]}>{summary.totalItems}</Text>
                      </View>
                      <View style={[styles.summaryCard, styles.summaryCardHighlight, { backgroundColor: theme.primary }]}>
                        <Text style={styles.summaryLabel}>Revenue</Text>   
                        <Text style={styles.summaryValueHighlight}>${summary.totalRevenue.toFixed(2)}</Text>
                      </View>
                    </View>

                    <View style={[styles.paymentBreakdownContainer, { backgroundColor: theme.surface }]}>
                      <Text style={[styles.breakdownTitle, { color: theme.text }]}>{t.paymentMethods}</Text>
                      {Object.entries(summary.paymentBreakdown).map(([method, amount], index) => (
                        <View key={`breakdown-${method}-${index}`} style={[styles.breakdownRow, { borderBottomColor: theme.border }]}>
                          <Text style={[styles.breakdownMethod, { color: theme.textSecondary }]}>{method}</Text>
                          <Text style={[styles.breakdownAmount, { color: theme.primary }]}>${(amount as number).toFixed(2)}</Text>
                        </View>
                      ))}
                    </View>

                    <Text style={[styles.salesListTitle, { color: theme.text }]}>{t.transactionHistory}</Text>
                    {salesHistory.map((sale, index) => (
                      <View key={`sale-${sale.id}-${index}`} style={[styles.saleItem, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.saleHeader}>
                          <View style={styles.saleHeaderLeft}>
                            <Text style={[styles.saleDate, { color: theme.textSecondary }]}>
                              {new Date(sale.date).toLocaleDateString()}
                            </Text>
                            <Text style={[styles.saleTime, { color: theme.textSecondary }]}>
                              {new Date(sale.date).toLocaleTimeString()}
                            </Text>
                          </View>
                          <View style={[styles.paymentBadge, { backgroundColor: theme.success + '20' }]}>
                            <Text style={[styles.paymentBadgeText, { color: theme.success }]}>
                              {sale.paymentMethod}
                            </Text>
                          </View>
                        </View>
                        
                        <View style={styles.saleItemsContainer}>
                          {sale.items?.map((item: any, idx: number) => (
                            <View key={`item-${sale.id}-${idx}`} style={styles.saleItemRow}>
                              <View style={styles.saleItemLeft}>
                                <Text style={[styles.saleItemName, { color: theme.text }]} numberOfLines={1}>
                                  {item.name}
                                </Text>
                                <Text style={[styles.saleItemQuantity, { color: theme.textSecondary }]}>
                                  x{item.quantity}
                                </Text>
                              </View>
                              <Text style={[styles.saleItemPrice, { color: theme.primary }]}>
                                ${(item.price * item.quantity).toFixed(2)}
                              </Text>
                            </View>
                          ))}
                        </View>

                        <View style={[styles.saleTotalContainer, { borderTopColor: theme.border }]}>
                          <Text style={[styles.saleTotalLabel, { color: theme.text }]}>{t.total}:</Text>
                          <Text style={[styles.saleTotalValue, { color: theme.primary }]}>
                            ${sale.total?.toFixed(2)}
                          </Text>
                        </View>
                      </View>
                    ))}

                    {salesHistory.length === 0 && (
                      <View style={styles.noSalesContainer}>
                        <Text style={[styles.noSalesText, { color: theme.textSecondary }]}>{t.noSales}</Text>
                      </View>
                    )}
                  </>
                ) : (
                  /* ===== CATEGORIES TAB ===== */
                  <>
                    {/* Category Summary Cards */}
                    <View style={styles.summaryContainer}>
                      <View style={[styles.summaryCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Categories</Text>
                        <Text style={[styles.summaryValue, { color: theme.text }]}>{categorySummary.totalCategories}</Text>
                      </View>
                      <View style={[styles.summaryCard, { backgroundColor: theme.surface }]}>
                        <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Items</Text>
                        <Text style={[styles.summaryValue, { color: theme.text }]}>{categorySummary.totalItems}</Text>
                      </View>
                      <View style={[styles.summaryCard, styles.summaryCardHighlight, { backgroundColor: theme.primary }]}>
                        <Text style={styles.summaryLabel}>Revenue</Text>   
                        <Text style={styles.summaryValueHighlight}>{formatCurrency(categorySummary.totalRevenue)}</Text>
                      </View>
                    </View>

                    {!selectedCategory ? (
                      /* 📁 CATEGORIES LIST */
                      categories.length > 0 ? (
                        categories.map((cat, index) => (
                          <TouchableOpacity
                            key={`cat-${index}`}
                            style={[styles.categoryCard, { backgroundColor: theme.card }]}
                            onPress={() => loadCategoryItems(cat.name)}
                          >
                            <View style={styles.categoryHeader}>
                              <Text style={[styles.categoryName, { color: theme.text }]}>
                                {cat.name}
                              </Text>
                              <View style={[styles.categoryBadge, { backgroundColor: theme.primary }]}>
                                <Text style={styles.categoryBadgeText}>{cat.itemCount || cat.items || 0} items</Text>
                              </View>
                            </View>
                            
                            <View style={styles.categoryStats}>
                              <View style={styles.statItem}>
                                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Revenue</Text>
                                <Text style={[styles.statValue, { color: theme.primary }]}>
                                  {formatCurrency(cat.totalRevenue || cat.revenue || 0)}
                                </Text>
                              </View>
                              <View style={styles.statItem}>
                                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Sold</Text>
                                <Text style={[styles.statValue, { color: theme.text }]}>
                                  {cat.totalQuantity || cat.quantity || 0} pcs
                                </Text>
                              </View>
                            </View>

                            {/* Preview of top items */}
                            {cat.items && cat.items.length > 0 && (
                              <View style={styles.itemPreview}>
                                {cat.items.slice(0, 2).map((item: any, idx: number) => (
                                  <Text key={`preview-${idx}`} style={[styles.previewText, { color: theme.textSecondary }]}>
                                    • {item.name} ({item.quantity}x)
                                  </Text>
                                ))}
                                {cat.items.length > 2 && (
                                  <Text style={[styles.previewText, { color: theme.textSecondary }]}>
                                    • +{cat.items.length - 2} more...
                                  </Text>
                                )}
                              </View>
                            )}
                          </TouchableOpacity>
                        ))
                      ) : (
                        <View style={styles.noSalesContainer}>
                          <Text style={[styles.noSalesText, { color: theme.textSecondary }]}>
                            No categories found for selected period
                          </Text>
                        </View>
                      )
                    ) : (
                      /* 📦 SELECTED CATEGORY VIEW */
                      <View>
                        <TouchableOpacity
                          style={styles.backBtn}
                          onPress={() => {
                            setSelectedCategory(null);
                            setCategoryItems([]);
                            setCategoryTransactions([]);
                            setShowTransactions(false);
                          }}
                        >
                          <Text style={[styles.backBtnText, { color: theme.primary }]}>← Back to Categories</Text>
                        </TouchableOpacity>

                        <Text style={[styles.categoryTitle, { color: theme.text }]}>
                          {selectedCategory}
                        </Text>

                        {/* View Toggle - Items vs Transactions */}
                        <View style={styles.viewToggle}>
                          <TouchableOpacity
                            style={[
                              styles.toggleBtn,
                              !showTransactions && styles.toggleBtnActive,
                              !showTransactions && { backgroundColor: theme.primary }
                            ]}
                            onPress={() => setShowTransactions(false)}
                          >
                            <Text style={[
                              styles.toggleBtnText,
                              { color: !showTransactions ? '#fff' : theme.text }
                            ]}>
                              📦 Items ({categoryItems.length})
                            </Text>
                          </TouchableOpacity>
                          
                          <TouchableOpacity
                            style={[
                              styles.toggleBtn,
                              showTransactions && styles.toggleBtnActive,
                              showTransactions && { backgroundColor: theme.primary }
                            ]}
                            onPress={() => setShowTransactions(true)}
                          >
                            <Text style={[
                              styles.toggleBtnText,
                              { color: showTransactions ? '#fff' : theme.text }
                            ]}>
                              📋 Transactions ({categoryTransactions.length})
                            </Text>
                          </TouchableOpacity>
                        </View>

                        {!showTransactions ? (
                          /* === ITEMS VIEW === */
                          <>
                            {/* Category Summary */}
                            {categoryItems.length > 0 && (
                              <View style={[styles.categorySummary, { backgroundColor: theme.surface }]}>
                                <View style={styles.categorySummaryRow}>
                                  <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Revenue:</Text>
                                  <Text style={[styles.summaryValue, { color: theme.primary }]}>
                                    {formatCurrency(categoryItems.reduce((sum, item) => sum + (item.revenue || 0), 0))}
                                  </Text>
                                </View>
                                <View style={styles.categorySummaryRow}>
                                  <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Items:</Text>
                                  <Text style={[styles.summaryValue, { color: theme.text }]}>
                                    {categoryItems.reduce((sum, item) => sum + (item.quantity || 0), 0)} pcs
                                  </Text>
                                </View>
                              </View>
                            )}

                            {/* Items in this category */}
                            {categoryItems.length > 0 ? (
                              categoryItems.map((item, index) => (
                                <View key={`cat-item-${index}`} style={[styles.categoryItemCard, { backgroundColor: theme.card }]}>
                                  <View style={styles.categoryItemHeader}>
                                    <Text style={[styles.categoryItemName, { color: theme.text }]}>
                                      {index + 1}. {item.name}
                                    </Text>
                                    {index === 0 && (
                                      <View style={[styles.topBadge, { backgroundColor: '#FFD700' }]}>
                                        <Text style={styles.topBadgeText}>🔥 Top Seller</Text>
                                      </View>
                                    )}
                                  </View>
                                  
                                  <View style={styles.categoryItemStats}>
                                    <View style={styles.categoryItemStat}>
                                      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Quantity</Text>
                                      <Text style={[styles.statValue, { color: theme.text }]}>{item.quantity || 0}</Text>
                                    </View>
                                    <View style={styles.categoryItemStat}>
                                      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Revenue</Text>
                                      <Text style={[styles.statValue, { color: theme.primary }]}>{formatCurrency(item.revenue || 0)}</Text>
                                    </View>
                                    <View style={styles.categoryItemStat}>
                                      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Price</Text>
                                      <Text style={[styles.statValue, { color: theme.text }]}>{formatCurrency(item.price || 0)}</Text>
                                    </View>
                                  </View>

                                  {/* Transaction count */}
                                  <View style={[styles.salesCount, { borderTopColor: theme.border }]}>
                                    <Text style={[styles.salesCountText, { color: theme.textSecondary }]}>
                                      Sold in {item.transactionCount || item.sales || 1} transaction{(item.transactionCount || item.sales || 1) > 1 ? 's' : ''}
                                    </Text>
                                  </View>
                                </View>
                              ))
                            ) : (
                              <View style={styles.noItemsContainer}>
                                <Text style={[styles.noItemsText, { color: theme.textSecondary }]}>
                                  No items sold in this category
                                </Text>
                              </View>
                            )}
                          </>
                        ) : (
                          /* === TRANSACTIONS VIEW === */
                          <>
                            {categoryTransactions.length > 0 ? (
                              <>
                                {/* Summary for transactions */}
                                <View style={[styles.categorySummary, { backgroundColor: theme.surface }]}>
                                  <View style={styles.categorySummaryRow}>
                                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Transactions:</Text>
                                    <Text style={[styles.summaryValue, { color: theme.primary }]}>
                                      {categoryTransactions.length}
                                    </Text>
                                  </View>
                                  <View style={styles.categorySummaryRow}>
                                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Items:</Text>
                                    <Text style={[styles.summaryValue, { color: theme.text }]}>
                                      {categoryTransactions.reduce((sum, t) => sum + t.quantity, 0)} pcs
                                    </Text>
                                  </View>
                                </View>

                                {/* Group and display transactions */}
                                {Object.values(groupTransactionsBySale(categoryTransactions)).map((sale: any, index: number) => (
                                  <View key={`sale-${index}`} style={[styles.transactionCard, { backgroundColor: theme.card }]}>
                                    <View style={styles.transactionHeader}>
                                      <View>
                                        <Text style={[styles.transactionId, { color: theme.textSecondary }]}>
                                          #{sale.id}
                                        </Text>
                                        <Text style={[styles.transactionTime, { color: theme.textSecondary }]}>
                                          {formatDateTime(sale.date).date} at {formatDateTime(sale.date).time}
                                        </Text>
                                      </View>
                                      <Text style={[styles.transactionTotal, { color: theme.primary }]}>
                                        {formatCurrency(sale.total)}
                                      </Text>
                                    </View>
                                    
                                    {/* Items in this transaction */}
                                    {sale.items.map((item: any, idx: number) => (
                                      <View key={`trans-item-${idx}`} style={styles.transactionItem}>
                                        <View style={styles.transactionItemLeft}>
                                          <Text style={[styles.transactionItemName, { color: theme.text }]}>
                                            {item.name}
                                          </Text>
                                          <Text style={[styles.transactionItemQty, { color: theme.textSecondary }]}>
                                            x{item.quantity}
                                          </Text>
                                        </View>
                                        <Text style={[styles.transactionItemPrice, { color: theme.primary }]}>
                                          {formatCurrency(item.price * item.quantity)}
                                        </Text>
                                      </View>
                                    ))}
                                  </View>
                                ))}
                              </>
                            ) : (
                              <View style={styles.noItemsContainer}>
                                <Text style={[styles.noItemsText, { color: theme.textSecondary }]}>
                                  No transactions for this category
                                </Text>
                              </View>
                            )}
                          </>
                        )}
                      </View>
                    )}
                  </>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  container: {
    flex: 1,

    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  containerMobile: {
    marginTop: 6,
  },
 header: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',  // This centers items vertically
  paddingHorizontal: 16,
  paddingVertical: 12,
  borderBottomWidth: 1,
  minHeight: 60,
},
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 8,
    minWidth: 44,
    alignItems: 'center',
  },
  closeText: {
    fontSize: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginHorizontal: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  filterBtn: {
    flex: 1,
    minWidth: 70,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 25,
    marginHorizontal: 3,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
  },
  filterBtnText: {
    fontSize: 13,
    fontWeight: '500',
  },
  customDateContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    marginHorizontal: 12,
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  dateButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    flex: 2,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  dateButtonText: {
    fontSize: 14,
  },
  applyButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
    minHeight: 50,
    justifyContent: 'center',
  },
  applyButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  contentScrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    minHeight: 80,
    justifyContent: 'center',
  },
  summaryCardHighlight: {
    backgroundColor: '#4CAF50',
  },
  summaryLabel: {
    fontSize: 13,
    marginBottom: 6,
    color: '#fff',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  summaryValueHighlight: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  paymentBreakdownContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    marginHorizontal: 12,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  breakdownMethod: {
    fontSize: 14,
  },
  breakdownAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  salesListTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginHorizontal: 12,
  },
  saleItem: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    marginHorizontal: 12,
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  saleHeaderLeft: {
    flex: 1,
  },
  saleDate: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  saleTime: {
    fontSize: 11,
  },
  paymentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  saleItemsContainer: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  saleItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  saleItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  saleItemName: {
    fontSize: 13,
    flex: 1,
    marginRight: 8,
  },
  saleItemQuantity: {
    fontSize: 12,
    marginRight: 8,
    minWidth: 35,
  },
  saleItemPrice: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 60,
    textAlign: 'right',
  },
  saleTotalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    paddingHorizontal: 4,
  },
  saleTotalLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  saleTotalValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  noSalesContainer: {
    padding: 40,
    alignItems: 'center',
  },
  noSalesText: {
    fontSize: 15,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Category specific styles
  categoryCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    marginHorizontal: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  categoryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 2,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemPreview: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  previewText: {
    fontSize: 11,
    marginBottom: 2,
  },
  backBtn: {
    padding: 12,
    marginBottom: 10,
    marginHorizontal: 12,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    marginHorizontal: 12,
  },
  categorySummary: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    marginHorizontal: 12,
  },
  categorySummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryItemCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    marginHorizontal: 12,
  },
  categoryItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryItemName: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  topBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  topBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
  },
  categoryItemStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  categoryItemStat: {
    alignItems: 'center',
  },
  salesCount: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  salesCountText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  noItemsContainer: {
    padding: 30,
    alignItems: 'center',
  },
  noItemsText: {
    fontSize: 14,
  },
  
  // New styles for transactions
  viewToggle: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginBottom: 16,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  toggleBtnActive: {
    backgroundColor: '#4A90E2',
  },
  toggleBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  transactionCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    marginHorizontal: 12,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  transactionId: {
    fontSize: 13,
    fontWeight: '600',
  },
  transactionTime: {
    fontSize: 11,
    marginTop: 2,
  },
  transactionTotal: {
    fontSize: 16,
    fontWeight: '700',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  transactionItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionItemName: {
    fontSize: 13,
    flex: 1,
  },
  transactionItemQty: {
    fontSize: 11,
    marginLeft: 8,
  },
  transactionItemPrice: {
    fontSize: 13,
    fontWeight: '500',
  },
});

export default React.memo(POSSalesReport);