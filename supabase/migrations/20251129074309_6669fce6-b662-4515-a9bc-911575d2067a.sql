-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create movies table
CREATE TABLE public.movies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  poster_url TEXT,
  trailer_url TEXT,
  synopsis TEXT,
  movie_cast TEXT[],
  movie_crew TEXT[],
  genre TEXT[] NOT NULL,
  language TEXT NOT NULL,
  duration INTEGER NOT NULL,
  release_date DATE NOT NULL,
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'now_showing', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create theaters table
CREATE TABLE public.theaters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  city TEXT NOT NULL,
  total_seats INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create showtimes table
CREATE TABLE public.showtimes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  movie_id UUID REFERENCES public.movies(id) ON DELETE CASCADE NOT NULL,
  theater_id UUID REFERENCES public.theaters(id) ON DELETE CASCADE NOT NULL,
  show_date DATE NOT NULL,
  show_time TIME NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  available_seats INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  showtime_id UUID REFERENCES public.showtimes(id) ON DELETE CASCADE NOT NULL,
  seats TEXT[] NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  booking_status TEXT DEFAULT 'confirmed' CHECK (booking_status IN ('confirmed', 'cancelled')),
  payment_status TEXT DEFAULT 'completed' CHECK (payment_status IN ('pending', 'completed', 'failed')),
  booking_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reviews table
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  movie_id UUID REFERENCES public.movies(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, movie_id)
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theaters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.showtimes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Movies policies (public read)
CREATE POLICY "Anyone can view movies"
  ON public.movies FOR SELECT
  USING (true);

-- Theaters policies (public read)
CREATE POLICY "Anyone can view theaters"
  ON public.theaters FOR SELECT
  USING (true);

-- Showtimes policies (public read)
CREATE POLICY "Anyone can view showtimes"
  ON public.showtimes FOR SELECT
  USING (true);

-- Bookings policies
CREATE POLICY "Users can view their own bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookings"
  ON public.bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings"
  ON public.bookings FOR UPDATE
  USING (auth.uid() = user_id);

-- Reviews policies
CREATE POLICY "Anyone can view reviews"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reviews"
  ON public.reviews FOR DELETE
  USING (auth.uid() = user_id);

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NEW.email
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_movies_updated_at
  BEFORE UPDATE ON public.movies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data for movies
INSERT INTO public.movies (title, poster_url, trailer_url, synopsis, movie_cast, movie_crew, genre, language, duration, release_date, status) VALUES
('The Cosmic Journey', 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=800', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'An epic space adventure about humanity''s first voyage to the edge of the known universe.', ARRAY['Chris Evans', 'Emma Stone', 'Michael B. Jordan'], ARRAY['Director: James Cameron', 'Producer: Kevin Feige'], ARRAY['Sci-Fi', 'Adventure', 'Drama'], 'English', 148, '2024-12-15', 'now_showing'),
('Shadows of Tomorrow', 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=800', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'A psychological thriller that explores the dark corners of the human mind.', ARRAY['Scarlett Johansson', 'Tom Hardy', 'Lupita Nyong''o'], ARRAY['Director: Christopher Nolan', 'Producer: Emma Thomas'], ARRAY['Thriller', 'Mystery', 'Drama'], 'English', 132, '2024-11-20', 'now_showing'),
('Bollywood Dreams', 'https://images.unsplash.com/photo-1574267432644-f610a4cf6a80?w=800', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'A musical romance set in the heart of Mumbai, following a dancer''s journey to stardom.', ARRAY['Deepika Padukone', 'Ranveer Singh'], ARRAY['Director: Sanjay Leela Bhansali', 'Music: A.R. Rahman'], ARRAY['Romance', 'Musical', 'Drama'], 'Hindi', 156, '2024-12-01', 'now_showing'),
('The Last Guardian', 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'A superhero faces his final battle to save the world from an ancient evil.', ARRAY['Robert Downey Jr.', 'Zendaya'], ARRAY['Director: Russo Brothers', 'Producer: Marvel Studios'], ARRAY['Action', 'Fantasy', 'Adventure'], 'English', 142, '2025-01-15', 'upcoming');

-- Insert sample theaters
INSERT INTO public.theaters (name, location, city, total_seats) VALUES
('CineMax Downtown', '123 Main Street', 'New York', 200),
('StarLight Cinema', '456 Park Avenue', 'New York', 180),
('Metro Movies', '789 Broadway', 'Los Angeles', 220),
('Royal Theatre', '321 Hollywood Blvd', 'Los Angeles', 250);

-- Insert sample showtimes
INSERT INTO public.showtimes (movie_id, theater_id, show_date, show_time, price, available_seats)
SELECT 
  m.id,
  t.id,
  CURRENT_DATE + (CASE WHEN random() < 0.5 THEN 0 ELSE 1 END),
  (ARRAY['10:00:00', '13:30:00', '17:00:00', '20:30:00'])[floor(random() * 4 + 1)]::TIME,
  12.99 + (random() * 7),
  t.total_seats
FROM public.movies m
CROSS JOIN public.theaters t
WHERE m.status = 'now_showing'
LIMIT 20;