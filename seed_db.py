import os
import pandas as pd
from supabase import create_client, Client
from dotenv import load_dotenv
import re
import random

# Загружаем переменные окружения
load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("❌ Ошибка: Не установлены переменные окружения SUPABASE_URL и SUPABASE_KEY. Добавьте их во флаговый или .env файл.")
    exit(1)

# Создаем клиента
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def clean_str(val):
    if pd.isna(val) or val is None:
        return ""
    return str(val).strip()

def clear_database():
    try:
        print("🧹 Очистка старых данных...")
        # Удаляем все записи (нужно передать валидный не пустой фильтр)
        # Так как включен CASCADE, удаление учителей удалит и расписание
        supabase.table("schedule").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
        supabase.table("teachers").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
        supabase.table("rooms").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
        print("✅ База данных очищена.")
    except Exception as e:
        print(f"⚠️ Предупреждение при очистке: {e}")

def seed_teachers():
    print("\n[1] === Запуск парсинга учителей ===")
    filename = "data/нагрузка учителей для хакатона 2025-2026.xlsx"
    try:
        if not os.path.exists(filename):
            print(f"⚠️ Файл '{filename}' не найден. Пропускаем.")
            return

        print(f"Читаем файл: {filename}")
        # Загружаем excel без шапки, так как шапка сложная
        df = pd.read_excel(filename)
        
        # ФИО находится во 2-й колонке (индекс 1), предмет - в 4-й (индекс 3)
        fio_col = df.columns[1]
        subject_col = df.columns[3]
        hours_col = df.columns[-1] # Последняя колонка (Апталық жүктеме)

        teachers_data = []
        for idx, row in df.iterrows():
            if len(teachers_data) >= 20:
                break # Заполняем ровно 20 учителей, как просили
                
            try:
                fio = clean_str(row[fio_col])
                subject = clean_str(row[subject_col]) if subject_col else "Без предмета"
                
                # Игнорируем пустые, '0' и служебные строки
                if not fio or fio.lower() == 'nan' or fio == '0' or 'аты-жөні' in fio:
                    continue
                    
                max_hours = 20
                try:
                    val = clean_str(row[hours_col])
                    if val and val.lower() != 'nan':
                        max_hours = int(float(val))
                except:
                    pass

                # Генерация моковых расширенных данных
                positions = ["Учитель-модератор", "Учитель-эксперт", "Учитель-исследователь", "Педагог-мастер"]
                quals = [subject.lower(), "ұбт", "олимпиада", "кружок"] 
                langs = random.choice([["kz", "ru"], ["kz"], ["ru"]])
                classes = random.sample(["7А", "7Б", "8А", "9Б", "10А", "11А"], k=random.randint(2, 4))
                floor = random.randint(1, 4)
                assigned_room = f"{floor}0{random.randint(1,9)}"
                phone = f"+77{random.randint(70,78)}{random.randint(1000000,9999999)}"

                teachers_data.append({
                    "full_name": fio,
                    "full_name_ru": fio,
                    "full_name_kz": fio,
                    "position": random.choice(positions),
                    "qualifications": quals,
                    "assigned_room_number": assigned_room,
                    "room_floor": floor,
                    "teaching_languages": langs,
                    "assigned_classes": classes,
                    "telegram_phone": phone,
                    "telegram_user_id": str(random.randint(100000000, 999999999)),
                    "current_hours": max_hours - random.randint(0, 4), # Немного разбавим текущую нагрузку
                    "max_hours": max_hours,
                    "is_sick": False,
                    "is_on_vacation": False,
                    "is_substituting": False,
                    "subject": subject
                })
            except Exception as e_row:
                print(f"  [!] Ошибка при парсинге учителя на строке {idx}: {e_row}")
            
        if teachers_data:
            res = supabase.table("teachers").insert(teachers_data).execute()
            print(f"✅ Успешно загружено {len(res.data)} учителей (например, {teachers_data[0]['full_name']}).")
            
    except Exception as e:
        print(f"❌ Критическая ошибка в seed_teachers: {str(e)}")

def seed_rooms():
    print("\n[2] === Запуск парсинга кабинетов ===")
    # Кабинеты находятся в том же файле, но на другом листе
    filename = "data/нагрузка учителей для хакатона 2025-2026.xlsx"
    try:
        if not os.path.exists(filename):
            print(f"⚠️ Файл '{filename}' не найден в папке data. Пропускаем.")
            return

        print(f"Читаем файл: {filename} (лист 'Кабинеттер тізімі')")
        df = pd.read_excel(filename, sheet_name="Кабинеттер тізімі")
        
        number_col = next((c for c in df.columns if any(x in str(c).lower() for x in ['№', 'кабинет', 'уд', 'бөлме', 'кабинеті'])), df.columns[0])
        cap_col = next((c for c in df.columns if any(x in str(c).lower() for x in ['сыйымдылығы', 'орын', 'вместимость', 'көлемі'])), df.columns[1] if len(df.columns) > 1 else None)

        rooms_data = []
        for idx, row in df.iterrows():
            try:
                room_number = clean_str(row[number_col])
                if not room_number or room_number.lower() == 'nan' or '№' in room_number:
                    continue

                capacity = 30
                if cap_col and clean_str(row[cap_col]):
                    try:
                        capacity = int(float(str(row[cap_col]).replace(',', '.')))
                    except ValueError:
                        pass

                rooms_data.append({
                    "room_number": str(room_number),
                    "capacity": capacity,
                    "description": ""
                })
            except Exception as e_row:
                 print(f"  [!] Ошибка при парсинге кабинета на строке {idx}: {e_row}")
            
        if rooms_data:
            res = supabase.table("rooms").insert(rooms_data).execute()
            print(f"✅ Успешно загружено {len(res.data)} кабинетов (например, каб. {rooms_data[0]['room_number']}).")

    except Exception as e:
        print(f"❌ Критическая ошибка в seed_rooms: {str(e)}")

def seed_schedule():
    print("\n[3] === Запуск парсинга расписания ===")
    filename = "data/для хакатона расписание.xlsx"
    try:
        if not os.path.exists(filename):
            print(f"⚠️ Файл '{filename}' не найден. Пропускаем.")
            return

        # Запрашиваем ID учителей и кабинетов для маппинга
        teachers_db = supabase.table("teachers").select("id, full_name").execute().data
        rooms_db = supabase.table("rooms").select("id, room_number").execute().data

        print(f"Читаем файл: {filename}")
        
        # Сначала загружаем без шапки, чтобы найти правильную строку с заголовками
        df_raw = pd.read_excel(filename, header=None)
        header_idx = 0
        for i, row in df_raw.iterrows():
            row_str = " ".join(str(x) for x in row.values)
            if 'Уақыт' in row_str or '7A' in row_str:
                header_idx = i
                break
        
        print(f"  --> Найдена шапка таблицы на строке {header_idx}")
        df = pd.read_excel(filename, header=header_idx)
        
        # День недели: колонка 0. Где колонка 1 (№) пустая - там название дня недели
        df['day_of_week'] = df.iloc[:, 0].where(df.iloc[:, 1].isna())
        df['day_of_week'] = df['day_of_week'].ffill()
        
        # Убираем лишние строки без расписания
        df = df.dropna(subset=[df.columns[1]])
        
        lesson_col = df.columns[1]
        
        # Названия классов - колонки, которые не являются служебными
        class_cols = []
        for c in df.columns[2:-1]:
            c_str = str(c).strip().lower()
            if 'каб' not in c_str and 'unnamed' not in c_str and len(c_str) > 0 and c_str != 'nan':
                class_cols.append(c)
        
        print(f"  --> Найдены классы: {', '.join([str(c) for c in class_cols])}")
        
        schedule_data = []
        for idx, row in df.iterrows():
            try:
                day = clean_str(row['day_of_week'])
                lesson_str = clean_str(row[lesson_col])
                
                lesson_numbers = re.findall(r'\d+', lesson_str)
                if not lesson_numbers:
                    continue
                lesson_number = int(lesson_numbers[0])
                
                for c_val in class_cols:
                    content = clean_str(row[c_val])
                    if not content or content.lower() == 'nan':
                        continue
                        
                    # Маппинг Учителя: ищем слово длиннее 3 символов из базы в тексте ячейки
                    teacher_id = None
                    for t in teachers_db:
                        words = [w.lower() for w in t['full_name'].split()]
                        last_name = next((w for w in words if len(w) > 3), None)
                        if last_name and last_name in content.lower():
                            teacher_id = t['id']
                            break
                    
                    # Маппинг Кабинета (обычно в следующей колонке)
                    room_id = None
                    try:
                        c_idx = df.columns.get_loc(c_val)
                        if isinstance(c_idx, np.ndarray):
                            c_idx = c_idx.nonzero()[0][0]  # На случай дубликатов
                        next_val = clean_str(row.iloc[c_idx + 1])
                        
                        if next_val and next_val.lower() != 'nan':
                            for r in rooms_db:
                                if re.search(rf'\b{r["room_number"]}\b', next_val):
                                    room_id = r['id']
                                    break
                    except:
                        pass
                    
                    if teacher_id:
                        schedule_data.append({
                            "teacher_id": teacher_id,
                            "room_id": room_id,
                            "class_name": str(c_val).strip(),
                            "day_of_week": day.capitalize() if day else "Понедельник",
                            "lesson_number": lesson_number
                        })
            except Exception as dict_e:
                print(f"  [!] Ошибка при парсинге ячейки расписания (индекс {idx}): {dict_e}")

        if schedule_data:
            batch_size = 100
            added = 0
            for i in range(0, len(schedule_data), batch_size):
                batch = schedule_data[i:i+batch_size]
                res = supabase.table("schedule").insert(batch).execute()
                added += len(res.data)
            print(f"✅ Успешно распарсено и загружено: {added} уроков в расписание.")
        else:
            print("⚠️ Расписание оказалось пустым после маппинга.")

    except Exception as e:
        print(f"❌ Критическая ошибка в seed_schedule: {str(e)}")

if __name__ == "__main__":
    print("🚀 Начинаем процесс Database Seeding...\n" + "="*40)
    clear_database()
    seed_teachers()
    seed_rooms()
    seed_schedule()
    print("\n" + "="*40 + "\n✅ Процесс Data Pipeline завершен!")
