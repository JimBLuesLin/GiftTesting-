import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import Header from './src/components/Header';
import Card from './src/components/Card';

const App = () => {
  const cards = [
    {
      title: '功能一',
      description: '这是第一个功能模块的描述。可以在这里添加详细的功能说明，帮助用户了解这个功能的用途和特点。',
    },
    {
      title: '功能二',
      description: '这是第二个功能模块的描述。可以在这里添加详细的功能说明，帮助用户了解这个功能的用途和特点。',
    },
    {
      title: '功能三',
      description: '这是第三个功能模块的描述。可以在这里添加详细的功能说明，帮助用户了解这个功能的用途和特点。',
    },
    {
      title: '功能四',
      description: '这是第四个功能模块的描述。可以在这里添加详细的功能说明，帮助用户了解这个功能的用途和特点。',
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <Header title="GiftTesting" />
      <ScrollView contentContainerStyle={styles.content}>
        {cards.map((card, index) => (
          <Card key={index} title={card.title} description={card.description} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    paddingVertical: 16,
  },
});

export default App;