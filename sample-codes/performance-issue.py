"""
Sample Python code with performance issues.
This file demonstrates O(n²) algorithms and inefficient patterns.
"""

def find_duplicates_slow(numbers):
    """
    Find duplicate numbers in a list.
    BUG: O(n²) time complexity - very slow for large lists!
    """
    duplicates = []
    
    for i in range(len(numbers)):
        for j in range(i + 1, len(numbers)):
            if numbers[i] == numbers[j] and numbers[i] not in duplicates:
                duplicates.append(numbers[i])
    
    return duplicates


def remove_duplicates_inefficient(items):
    """
    Remove duplicates from list while preserving order.
    BUG: O(n²) due to 'in' check on list in loop
    """
    result = []
    
    for item in items:
        if item not in result:  # O(n) operation in O(n) loop = O(n²)
            result.append(item)
    
    return result


def find_common_elements(list1, list2):
    """
    Find common elements between two lists.
    BUG: Nested loops create O(n*m) complexity
    """
    common = []
    
    for item1 in list1:
        for item2 in list2:
            if item1 == item2 and item1 not in common:
                common.append(item1)
    
    return common


def calculate_distances(points):
    """
    Calculate distances between all pairs of points.
    BUG: Inefficient nested loops with redundant calculations
    """
    distances = []
    
    for i in range(len(points)):
        for j in range(len(points)):
            if i != j:
                # Calculating same distance twice (i,j) and (j,i)
                x1, y1 = points[i]
                x2, y2 = points[j]
                distance = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
                distances.append(distance)
    
    return distances


def string_concatenation_slow(words):
    """
    Concatenate many strings together.
    BUG: String concatenation in loop is O(n²) in Python
    """
    result = ""
    
    for word in words:
        result = result + word + " "  # Creates new string each time!
    
    return result.strip()


def nested_list_search(matrix, target):
    """
    Search for value in 2D matrix.
    BUG: Doesn't utilize sorted property, checks every element
    """
    for row in matrix:
        for value in row:
            if value == target:
                return True
    return False


def bubble_sort_implementation(arr):
    """
    Sort array using bubble sort.
    BUG: O(n²) algorithm when better alternatives exist
    """
    n = len(arr)
    
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    
    return arr


class DataAnalyzer:
    """Class with inefficient data processing methods"""
    
    def __init__(self, data):
        self.data = data
    
    def find_pairs_with_sum(self, target_sum):
        """
        Find all pairs that sum to target.
        BUG: O(n²) brute force approach
        """
        pairs = []
        
        for i in range(len(self.data)):
            for j in range(i + 1, len(self.data)):
                if self.data[i] + self.data[j] == target_sum:
                    pairs.append((self.data[i], self.data[j]))
        
        return pairs
    
    def count_frequency(self):
        """
        Count frequency of each element.
        BUG: Using count() in loop is O(n²)
        """
        frequencies = {}
        
        for item in self.data:
            frequencies[item] = self.data.count(item)  # O(n) inside O(n) loop!
        
        return frequencies


if __name__ == "__main__":
    # Test with large datasets to see performance issues
    large_list = list(range(1000)) * 2  # 2000 elements with duplicates
    
    print("Finding duplicates (slow)...")
    duplicates = find_duplicates_slow(large_list)
    
    print("Removing duplicates (inefficient)...")
    unique = remove_duplicates_inefficient(large_list)
    
    print("String concatenation (slow)...")
    words = ["word"] * 1000
    result = string_concatenation_slow(words)
    
    print("All operations complete (but very slow!)")
