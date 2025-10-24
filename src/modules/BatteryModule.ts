import { NativeModules, NativeEventEmitter, EmitterSubscription } from 'react-native';

// NativeModules: Objeto que contiene todos los módulos nativos registrados
const { BatteryModule } = NativeModules;

// Interfaz TypeScript para tipar la información de batería
export interface BatteryInfo {
  level: number;           // Porcentaje de batería (0-100)
  isCharging: boolean;     // Si está cargando
  chargingType: string;    // Tipo de carga (USB, AC, Inalámbrica)
  temperature: number;     // Temperatura en Celsius
  voltage: number;         // Voltaje en milivoltios
  health: string;          // Estado de salud
  technology: string;      // Tecnología (Li-ion, Li-poly, etc)
}

export interface BatteryChangeEvent {
  level: number;
  isCharging: boolean;
}

// NativeEventEmitter: Permite escuchar eventos del módulo nativo
const batteryEventEmitter = new NativeEventEmitter(BatteryModule);

/**
 * Clase que encapsula todas las funcionalidades del módulo de batería
 * Proporciona una API limpia y tipada para usar en React Native
 */
class BatteryModuleWrapper {
  /**
   * Obtiene la información actual de la batería
   * @returns Promise con todos los datos de batería
   */
  async getBatteryInfo(): Promise<BatteryInfo> {
    try {
      return await BatteryModule.getBatteryInfo();
    } catch (error) {
      console.error('Error al obtener info de batería:', error);
      throw error;
    }
  }

  /**
   * Inicia el monitoreo continuo de cambios en la batería
   * @returns Promise con mensaje de confirmación
   */
  async startBatteryMonitoring(): Promise<string> {
    try {
      return await BatteryModule.startBatteryMonitoring();
    } catch (error) {
      console.error('Error al iniciar monitoreo:', error);
      throw error;
    }
  }

  /**
   * Detiene el monitoreo de batería
   * @returns Promise con mensaje de confirmación
   */
  async stopBatteryMonitoring(): Promise<string> {
    try {
      return await BatteryModule.stopBatteryMonitoring();
    } catch (error) {
      console.error('Error al detener monitoreo:', error);
      throw error;
    }
  }

  /**
   * Suscribe un listener a los cambios de batería
   * @param callback Función que se ejecuta en cada cambio
   * @returns Subscription que se puede usar para desuscribirse
   */
  addBatteryListener(
    callback: (event: BatteryChangeEvent) => void
  ): EmitterSubscription {
    // addListener: Registra un callback para un evento específico
    return batteryEventEmitter.addListener('onBatteryChange', callback);
  }

  /**
   * Remueve todos los listeners de batería
   */
  removeAllListeners(): void {
    batteryEventEmitter.removeAllListeners('onBatteryChange');
  }
}

// Exportar una instancia singleton
export default new BatteryModuleWrapper();