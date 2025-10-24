import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';
import BatteryModule, { BatteryInfo, BatteryChangeEvent } from './src/modules/BatteryModule';
import { EmitterSubscription } from 'react-native';

export default function App() {
  // Estados para manejar la información
  const [batteryInfo, setBatteryInfo] = useState<BatteryInfo | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  
  // Ref para guardar la suscripción y poder limpiarla después
  const subscriptionRef = useRef<EmitterSubscription | null>(null);

  /**
   * useEffect: Hook para limpiar recursos cuando el componente se desmonta
   * Es MUY IMPORTANTE limpiar los listeners para evitar memory leaks
   */
  useEffect(() => {
    return () => {
      // Cleanup: Se ejecuta cuando el componente se desmonta
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
      }
      BatteryModule.stopBatteryMonitoring();
      BatteryModule.removeAllListeners();
    };
  }, []);

  /**
   * Función para obtener información actual de batería
   */
  const handleGetBatteryInfo = async () => {
    try {
      const info = await BatteryModule.getBatteryInfo();
      setBatteryInfo(info);
      addLog('Información obtenida correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo obtener la información de batería');
      addLog(`Error: ${error}`);
    }
  };

  /**
   * Función para iniciar el monitoreo en tiempo real
   */
  const handleStartMonitoring = async () => {
    try {
      // Primero verificamos si ya hay un listener activo
      if (subscriptionRef.current) {
        addLog('Ya existe un monitoreo activo');
        return;
      }

      // Suscribirse a los eventos de cambio de batería
      subscriptionRef.current = BatteryModule.addBatteryListener(
        (event: BatteryChangeEvent) => {
          // Este callback se ejecuta cada vez que cambia la batería
          addLog(`Batería: ${event.level.toFixed(1)}% - ${event.isCharging ? 'Cargando' : 'No cargando'}`);
          
          // Actualizar la info completa cada vez
          handleGetBatteryInfo();
        }
      );

      // Iniciar el monitoreo en el lado nativo
      const result = await BatteryModule.startBatteryMonitoring();
      setIsMonitoring(true);
      addLog(result);
      
      // Obtener info inicial
      await handleGetBatteryInfo();
    } catch (error) {
      Alert.alert('Error', 'No se pudo iniciar el monitoreo');
      addLog(`Error: ${error}`);
    }
  };

  /**
   * Función para detener el monitoreo
   */
  const handleStopMonitoring = async () => {
    try {
      // Remover el listener de eventos
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }

      // Detener el monitoreo en el lado nativo
      const result = await BatteryModule.stopBatteryMonitoring();
      setIsMonitoring(false);
      addLog(result);
    } catch (error) {
      Alert.alert('Error', 'No se pudo detener el monitoreo');
      addLog(`Error: ${error}`);
    }
  };

  /**
   * Función auxiliar para agregar logs
   */
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev].slice(0, 10));
  };

  /**
   * Función para limpiar los logs
   */
  const clearLogs = () => {
    setLogs([]);
  };

  /**
   * Función para obtener el color según el nivel de batería
   */
  const getBatteryColor = (level: number): string => {
    if (level > 50) return '#4CAF50'; // Verde
    if (level > 20) return '#FF9800'; // Naranja
    return '#F44336'; // Rojo
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Monitor de Batería</Text>
        <Text style={styles.subtitle}>Bare Workflow - Manual</Text>

        {/* Botones de control */}
        <View style={styles.buttonContainer}>
          <Button
            title="Obtener Info de Batería"
            onPress={handleGetBatteryInfo}
          />
          <Button
            title={isMonitoring ? "Detener Monitoreo" : "Iniciar Monitoreo"}
            onPress={isMonitoring ? handleStopMonitoring : handleStartMonitoring}
            color={isMonitoring ? "#F44336" : "#2196F3"}
          />
        </View>

        {/* Información de batería */}
        {batteryInfo && (
          <View style={styles.infoContainer}>
            <Text style={styles.infoTitle}>Información de Batería</Text>
            
            {/* Nivel de batería con barra visual */}
            <View style={styles.batteryLevelContainer}>
              <Text style={styles.batteryLevel}>
                {batteryInfo.level.toFixed(1)}%
              </Text>
              <View style={styles.batteryBar}>
                <View
                  style={[
                    styles.batteryBarFill,
                    {
                      width: `${batteryInfo.level}%`,
                      backgroundColor: getBatteryColor(batteryInfo.level),
                    },
                  ]}
                />
              </View>
            </View>

            {/* Detalles */}
            <View style={styles.detailsContainer}>
              <DetailRow
                label="Estado"
                value={batteryInfo.isCharging ? '🔌 Cargando' : '🔋 No cargando'}
              />
              <DetailRow
                label="Tipo de carga"
                value={batteryInfo.chargingType}
              />
              <DetailRow
                label="Temperatura"
                value={`${batteryInfo.temperature.toFixed(1)}°C`}
              />
              <DetailRow
                label="Voltaje"
                value={`${batteryInfo.voltage} mV`}
              />
              <DetailRow
                label="Salud"
                value={batteryInfo.health}
              />
              <DetailRow
                label="Tecnología"
                value={batteryInfo.technology}
              />
            </View>
          </View>
        )}

        {/* Logs */}
        <View style={styles.logsContainer}>
          <View style={styles.logsHeader}>
            <Text style={styles.logsTitle}>Registro de Eventos</Text>
            <Button title="Limpiar" onPress={clearLogs} />
          </View>
          {logs.length === 0 ? (
            <Text style={styles.noLogs}>No hay eventos registrados</Text>
          ) : (
            logs.map((log, index) => (
              <Text key={index} style={styles.logItem}>
                {log}
              </Text>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Componente auxiliar para mostrar filas de detalles
const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  buttonContainer: {
    gap: 10,
    marginBottom: 20,
  },
  infoContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  batteryLevelContainer: {
    marginBottom: 20,
  },
  batteryLevel: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
  },
  batteryBar: {
    height: 30,
    backgroundColor: '#e0e0e0',
    borderRadius: 15,
    overflow: 'hidden',
  },
  batteryBarFill: {
    height: '100%',
    borderRadius: 15,
  },
  detailsContainer: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  logsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  logsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  noLogs: {
    textAlign: 'center',
    color: '#999',
    fontStyle: 'italic',
    paddingVertical: 20,
  },
  logItem: {
    fontSize: 12,
    color: '#666',
    paddingVertical: 4,
    fontFamily: 'monospace',
  },
});